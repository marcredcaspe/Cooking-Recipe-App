<?php

namespace App\Services\RecipeSearch;

use Illuminate\Support\Collection;

/** What every search strategy returns, so the controller treats them all the same. */
final class SearchResult
{
    /**
     * @param  Collection  $local  Recipes found in our own database.
     * @param  array<int, array<string, mixed>>  $online  Recipes found on TheMealDB.
     * @param  bool  $onlineUnavailable  TheMealDB was asked but could not be reached.
     * @param  bool  $searchedOnline  TheMealDB was asked at all.
     */
    public function __construct(
        public readonly Collection $local,
        public readonly array $online,
        public readonly bool $onlineUnavailable,
        public readonly bool $searchedOnline,
    ) {
    }
}
