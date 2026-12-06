<?php

namespace App\Http\Controllers;

use App\Models\Meal;
use App\Models\UserFavorite;
use App\Services\MealDBService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * "My Kitchen" dashboard plus saving/removing favourites.
 */
class UserContentController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'tab' => ['nullable', 'in:recipes,favorites'],
            'q' => ['nullable', 'string', 'max:60'],
            'saved' => ['nullable', 'in:today,week,month,year'],
        ]);

        $user = $request->user();
        $q = trim($filters['q'] ?? '');
        $saved = $filters['saved'] ?? null;

        $favorites = UserFavorite::query()
            ->where('user_id', $user->id)
            ->whereHas('meal', fn ($query) => $query->search($q))
            ->when($saved, function ($query) use ($saved) {
                $since = match ($saved) {
                    'today' => now()->startOfDay(),
                    'week' => now()->subWeek(),
                    'month' => now()->subMonth(),
                    'year' => now()->subYear(),
                };
                $query->where('created_at', '>=', $since);
            })
            ->with('meal.creator:id,name')
            ->latest('created_at')
            ->get()
            ->map(fn (UserFavorite $fav) => $fav->meal
                ->setAttribute('saved_at', $fav->created_at)
                ->setAttribute('note', $fav->note))
            ->values();

        $myRecipes = Meal::query()
            ->where('user_id', $user->id)
            ->where('source', Meal::SOURCE_USER)
            ->search($q)
            ->withCount(['ingredients', 'steps', 'favorites'])
            ->latest()
            ->get();

        return Inertia::render('Dashboard', [
            'filters' => [
                'tab' => $filters['tab'] ?? 'recipes',
                'q' => $q,
                'saved' => $saved,
            ],
            'myRecipes' => $myRecipes,
            'favorites' => $favorites,
            'favoriteIds' => $user->favorites()->pluck('meal_id')->all(),
            'stats' => [
                'recipes' => Meal::where('user_id', $user->id)->count(),
                'favorites' => $user->favorites()->count(),
            ],
        ]);
    }

    /** Save a recipe to favourites (works for local and TheMealDB ids). */
    public function store(Request $request, MealDBService $mealDb, string $mealId): RedirectResponse
    {
        $meal = Meal::find($mealId);

        if (! $meal && ctype_digit($mealId)) {
            $api = $mealDb->find($mealId);
            $meal = $api ? $mealDb->persist($api) : null;
        }

        abort_unless($meal, 404);

        UserFavorite::firstOrCreate([
            'user_id' => $request->user()->id,
            'meal_id' => $meal->meal_id,
        ]);

        return back()->with('success', "Saved \"{$meal->title}\" to your favorites.");
    }

    /** Update the personal note on a saved recipe (the "U" in favourites CRUD). */
    public function update(Request $request, string $mealId): RedirectResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $favorite = UserFavorite::where('user_id', $request->user()->id)
            ->where('meal_id', $mealId)
            ->firstOrFail();

        $favorite->update(['note' => trim((string) ($data['note'] ?? '')) ?: null]);

        return back()->with('success', $favorite->note ? 'Your note was saved.' : 'Your note was removed.');
    }

    public function destroy(Request $request, string $mealId): RedirectResponse
    {
        $deleted = UserFavorite::where('user_id', $request->user()->id)
            ->where('meal_id', $mealId)
            ->delete();

        return back()->with(
            $deleted ? 'success' : 'info',
            $deleted ? 'Removed from your favorites.' : 'That recipe was not in your favorites.'
        );
    }
}
