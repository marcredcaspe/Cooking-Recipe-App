<?php

namespace App\Services\RecipeSearch\Strategies;

use App\Services\RecipeSearch\BaseRecipeSearch;
use App\Services\RecipeSearch\SearchResult;

/** "Community" filter: only recipes written by cooks on Kusina Recipes. Never calls TheMealDB. */
class CommunitySearch extends BaseRecipeSearch
{
    public function key(): string
    {
        return 'community';
    }

    public function search(string $term, ?string $category): SearchResult
    {
        return $this->result($this->searchDatabase($term, $category, communityOnly: true));
    }
}
