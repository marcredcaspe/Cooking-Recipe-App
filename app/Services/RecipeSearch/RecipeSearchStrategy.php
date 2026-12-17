<?php

namespace App\Services\RecipeSearch;

/**
 * Strategy pattern: one interface for every way the app can search for recipes.
 *
 * Each concrete strategy decides WHERE to look (our own database, TheMealDB,
 * or both). The controller only knows this interface, so a new search source
 * can be added by writing one new class, without touching the controller.
 */
interface RecipeSearchStrategy
{
    /** The value of the "source" filter that selects this strategy. */
    public function key(): string;

    public function search(string $term, ?string $category): SearchResult;
}
