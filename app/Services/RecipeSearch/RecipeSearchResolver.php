<?php

namespace App\Services\RecipeSearch;

use App\Services\RecipeSearch\Strategies\CommunitySearch;
use App\Services\RecipeSearch\Strategies\EverywhereSearch;
use App\Services\RecipeSearch\Strategies\MealDbSearch;

/**
 * Picks the search strategy that matches the "source" filter the user chose.
 * Adding a new source = write a strategy class and list it here.
 */
class RecipeSearchResolver
{
    /** @var array<string, RecipeSearchStrategy> */
    private array $strategies = [];

    public function __construct(EverywhereSearch $everywhere, CommunitySearch $community, MealDbSearch $mealDb)
    {
        foreach ([$everywhere, $community, $mealDb] as $strategy) {
            $this->strategies[$strategy->key()] = $strategy;
        }
    }

    /** The filter values the search form may send (used for validation). */
    public function keys(): array
    {
        return array_keys($this->strategies);
    }

    public function for(?string $source): RecipeSearchStrategy
    {
        return $this->strategies[$source ?? 'all'] ?? $this->strategies['all'];
    }
}
