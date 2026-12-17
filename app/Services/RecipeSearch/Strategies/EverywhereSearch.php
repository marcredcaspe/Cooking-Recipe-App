<?php

namespace App\Services\RecipeSearch\Strategies;

use App\Services\RecipeSearch\BaseRecipeSearch;
use App\Services\RecipeSearch\SearchResult;

/**
 * "Everywhere" filter: search our own kitchen first, and only ask TheMealDB
 * when nothing was found locally.
 */
class EverywhereSearch extends BaseRecipeSearch
{
    public function key(): string
    {
        return 'all';
    }

    public function search(string $term, ?string $category): SearchResult
    {
        $local = $this->searchDatabase($term, $category);

        if (! $this->askedSomething($term, $category) || $local->isNotEmpty()) {
            return $this->result($local);
        }

        [$online, $unavailable] = $this->searchMealDb($term, $category);

        return $this->result($local, $online, $unavailable, searchedOnline: true);
    }
}
