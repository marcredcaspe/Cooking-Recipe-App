<?php

namespace App\Services\RecipeSearch;

use App\Models\Meal;
use App\Services\MealDBService;
use Illuminate\Support\Collection;

/**
 * Shared building blocks for the concrete strategies: one query for our own
 * database and one call to TheMealDB. Each strategy combines them differently.
 */
abstract class BaseRecipeSearch implements RecipeSearchStrategy
{
    public const MAX_RESULTS = 48;

    public function __construct(protected MealDBService $mealDb)
    {
    }

    /** Search our own database (recipes written by cooks and recipes saved from TheMealDB). */
    protected function searchDatabase(string $term, ?string $category, bool $communityOnly = false): Collection
    {
        return Meal::query()
            ->with('creator:id,name')
            ->search($term)
            ->when($category, fn ($query) => $query->where('category', $category))
            ->when($communityOnly, fn ($query) => $query->where('source', Meal::SOURCE_USER))
            ->latest()
            ->take(self::MAX_RESULTS)
            ->get();
    }

    /**
     * Search TheMealDB.
     *
     * @return array{0: array<int, array<string, mixed>>, 1: bool} [recipes, unavailable]
     */
    protected function searchMealDb(string $term, ?string $category): array
    {
        $online = $term !== ''
            ? $this->mealDb->search($term)
            : $this->mealDb->byCategory($category);

        if ($term !== '' && $category) {
            $online = array_values(array_filter($online, fn ($m) => ($m['category'] ?? null) === $category));
        }

        return [$online, $this->mealDb->lastCallFailed()];
    }

    /** True when the user typed a term or picked a category. */
    protected function askedSomething(string $term, ?string $category): bool
    {
        return $term !== '' || (bool) $category;
    }

    /** Build the result, dropping online recipes we already have locally. */
    protected function result(Collection $local, array $online = [], bool $unavailable = false, bool $searchedOnline = false): SearchResult
    {
        $localIds = $local->pluck('meal_id')->all();
        $online = array_values(array_filter($online, fn ($m) => ! in_array($m['meal_id'], $localIds, true)));

        return new SearchResult($local, $online, $unavailable, $searchedOnline);
    }
}
