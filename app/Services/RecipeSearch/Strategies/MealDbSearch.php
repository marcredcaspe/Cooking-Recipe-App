<?php

namespace App\Services\RecipeSearch\Strategies;

use App\Services\RecipeSearch\BaseRecipeSearch;
use App\Services\RecipeSearch\SearchResult;

/** "TheMealDB" filter: skip our database and search TheMealDB directly. */
class MealDbSearch extends BaseRecipeSearch
{
    public function key(): string
    {
        return 'online';
    }

    public function search(string $term, ?string $category): SearchResult
    {
        if (! $this->askedSomething($term, $category)) {
            return $this->result(collect());
        }

        [$online, $unavailable] = $this->searchMealDb($term, $category);

        return $this->result(collect(), $online, $unavailable, searchedOnline: true);
    }
}
