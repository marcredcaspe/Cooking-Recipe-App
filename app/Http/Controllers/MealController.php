<?php

namespace App\Http\Controllers;

use App\Http\Requests\RecipeRequest;
use App\Models\Meal;
use App\Services\MealDBService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Recipes: browse, search, view, random, and CRUD for user-written recipes.
 */
class MealController extends Controller
{
    public function __construct(private MealDBService $mealDb)
    {
    }

    /** Landing page with featured recipes. */
    public function home(Request $request): Response
    {
        $featured = Meal::query()
            ->with('creator:id,name')
            ->latest()
            ->take(8)
            ->get();

        return Inertia::render('Welcome', [
            'featured' => $featured,
            'categories' => RecipeRequest::CATEGORIES,
            'favoriteIds' => $this->favoriteIds($request),
        ]);
    }

    /** Browse/search local recipes and TheMealDB together. */
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:60'],
            'category' => ['nullable', 'string', 'in:'.implode(',', RecipeRequest::CATEGORIES)],
            'source' => ['nullable', 'in:all,community,online'],
        ]);

        $q = trim($filters['q'] ?? '');
        $category = $filters['category'] ?? null;
        $source = $filters['source'] ?? 'all';

        // Step 1: search our own database first (community + saved recipes).
        $local = collect();
        if ($source !== 'online') {
            $local = Meal::query()
                ->with('creator:id,name')
                ->search($q)
                ->when($category, fn ($query) => $query->where('category', $category))
                ->when($source === 'community', fn ($query) => $query->where('source', Meal::SOURCE_USER))
                ->latest()
                ->take(48)
                ->get();
        }

        // Step 2: only when the database has nothing (or the user asked for
        // TheMealDB explicitly) do we call the external API.
        $online = [];
        $onlineUnavailable = false;
        $askedSomething = $q !== '' || $category;
        $searchedOnline = $source === 'online' || ($source === 'all' && $local->isEmpty());

        if ($askedSomething && $searchedOnline) {
            $online = $q !== ''
                ? $this->mealDb->search($q)
                : $this->mealDb->byCategory($category);

            if ($q !== '' && $category) {
                $online = array_values(array_filter($online, fn ($m) => ($m['category'] ?? null) === $category));
            }

            $onlineUnavailable = $this->mealDb->lastCallFailed();
        }

        $localIds = $local->pluck('meal_id')->all();
        $online = array_values(array_filter($online, fn ($m) => ! in_array($m['meal_id'], $localIds, true)));

        return Inertia::render('Recipes/Index', [
            'filters' => ['q' => $q, 'category' => $category, 'source' => $source],
            'categories' => RecipeRequest::CATEGORIES,
            'localResults' => $local,
            'onlineResults' => array_slice($online, 0, 48),
            'onlineUnavailable' => $onlineUnavailable,
            'searchedOnline' => $askedSomething && $searchedOnline,
            'favoriteIds' => $this->favoriteIds($request),
        ]);
    }

    /** Show one recipe. Unknown numeric ids are fetched from TheMealDB on demand. */
    public function show(Request $request, string $mealId): Response
    {
        $meal = Meal::with(['creator:id,name', 'ingredients', 'steps'])->find($mealId);

        if (! $meal && ctype_digit($mealId)) {
            $api = $this->mealDb->find($mealId);
            $meal = $api ? $this->mealDb->persist($api) : null;
        }

        abort_unless($meal, 404);

        $user = $request->user();
        $favorite = $user?->favorites()->where('meal_id', $meal->meal_id)->first();

        return Inertia::render('Recipes/Show', [
            'meal' => $meal,
            'isFavorite' => (bool) $favorite,
            'favoriteNote' => $favorite?->note,
            'can' => [
                'update' => $user ? $user->can('update', $meal) : false,
                'delete' => $user ? $user->can('delete', $meal) : false,
            ],
        ]);
    }

    /** Pick a random online recipe, save it, and open it. */
    public function random(): RedirectResponse
    {
        $api = $this->mealDb->random();

        if ($api) {
            $meal = $this->mealDb->persist($api);

            return redirect()->route('recipes.show', $meal->meal_id);
        }

        // Offline fallback: pick a random saved recipe instead.
        $meal = Meal::inRandomOrder()->first();

        if ($meal) {
            return redirect()->route('recipes.show', $meal->meal_id)
                ->with('info', 'Online recipes are unavailable right now, so here is one from your kitchen.');
        }

        return back()->with('error', 'We could not reach the recipe service. Check your internet connection and try again.');
    }

    public function create(Request $request): Response
    {
        return Inertia::render('Recipes/Form', [
            'meal' => null,
            // "No recipe found - add it?" passes the search term as the title.
            'suggestedTitle' => mb_substr(trim((string) $request->query('title', '')), 0, 100),
            'categories' => RecipeRequest::CATEGORIES,
        ]);
    }

    public function store(RecipeRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $meal = DB::transaction(function () use ($request, $data) {
            $meal = Meal::create([
                'title' => $data['title'],
                'category' => $data['category'] ?? null,
                'area' => $data['area'] ?? null,
                'youtube_url' => $data['youtube_url'] ?? null,
                'thumbnail' => $this->storeThumbnail($request, null),
                'source' => Meal::SOURCE_USER,
                'user_id' => $request->user()->id,
            ]);

            $this->syncLists($meal, $data['ingredients'], $data['steps']);

            return $meal;
        });

        return redirect()->route('recipes.show', $meal->meal_id)
            ->with('success', "\"{$meal->title}\" was published.");
    }

    public function edit(string $mealId): Response
    {
        $meal = Meal::with(['ingredients', 'steps'])->findOrFail($mealId);
        Gate::authorize('update', $meal);

        return Inertia::render('Recipes/Form', [
            'meal' => $meal->makeVisible('thumbnail')->setAttribute(
                'thumbnail_is_link',
                ! $meal->isUploadedThumbnail() && $meal->thumbnail_url !== null
            ),
            'categories' => RecipeRequest::CATEGORIES,
        ]);
    }

    public function update(RecipeRequest $request, string $mealId): RedirectResponse
    {
        $meal = Meal::findOrFail($mealId);
        Gate::authorize('update', $meal);

        $data = $request->validated();

        DB::transaction(function () use ($request, $meal, $data) {
            $meal->update([
                'title' => $data['title'],
                'category' => $data['category'] ?? null,
                'area' => $data['area'] ?? null,
                'youtube_url' => $data['youtube_url'] ?? null,
                'thumbnail' => $this->storeThumbnail($request, $meal),
            ]);

            $this->syncLists($meal, $data['ingredients'], $data['steps']);
        });

        return redirect()->route('recipes.show', $meal->meal_id)
            ->with('success', 'Your changes were saved.');
    }

    public function destroy(string $mealId): RedirectResponse
    {
        $meal = Meal::findOrFail($mealId);
        Gate::authorize('delete', $meal);

        $title = $meal->title;
        $this->deleteUploadedThumbnail($meal);
        $meal->delete(); // ingredients, steps and favourites cascade

        return redirect()->route('dashboard')->with('success', "\"{$title}\" was deleted.");
    }

    /** Old URL (/meal/{id}) kept working for any saved links. */
    public function legacyShow(string $mealId): RedirectResponse
    {
        return redirect()->route('recipes.show', $mealId, 301);
    }

    /**
     * Decide the thumbnail value: new upload > new link > remove > keep.
     */
    private function storeThumbnail(RecipeRequest $request, ?Meal $meal): ?string
    {
        if ($request->hasFile('thumbnail')) {
            if ($meal) {
                $this->deleteUploadedThumbnail($meal);
            }

            // hashName() gives a random file name, never the client's name.
            return $request->file('thumbnail')->store('recipes', 'public');
        }

        if ($request->filled('thumbnail_url')) {
            if ($meal && $meal->isUploadedThumbnail()) {
                $this->deleteUploadedThumbnail($meal);
            }

            return $request->input('thumbnail_url');
        }

        if ($request->boolean('remove_thumbnail')) {
            if ($meal) {
                $this->deleteUploadedThumbnail($meal);
            }

            return null;
        }

        return $meal?->getAttributes()['thumbnail'] ?? null;
    }

    private function deleteUploadedThumbnail(Meal $meal): void
    {
        if ($meal->isUploadedThumbnail()) {
            Storage::disk('public')->delete($meal->getAttributes()['thumbnail']);
        }
    }

    /**
     * @param  list<string>  $ingredients
     * @param  list<string>  $steps
     */
    private function syncLists(Meal $meal, array $ingredients, array $steps): void
    {
        $meal->ingredients()->delete();
        $meal->ingredients()->createMany(
            collect($ingredients)->map(fn ($text, $i) => ['position' => $i, 'ingredient' => $text])->all()
        );

        $meal->steps()->delete();
        $meal->steps()->createMany(
            collect($steps)->map(fn ($text, $i) => ['step_number' => $i + 1, 'step_description' => $text])->all()
        );
    }

    /**
     * @return list<string>
     */
    private function favoriteIds(Request $request): array
    {
        return $request->user()?->favorites()->pluck('meal_id')->all() ?? [];
    }
}
