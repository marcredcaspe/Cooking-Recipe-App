<?php

namespace Tests\Feature;

use App\Models\Meal;
use App\Services\RecipeSearch\RecipeSearchResolver;
use App\Services\RecipeSearch\Strategies\CommunitySearch;
use App\Services\RecipeSearch\Strategies\EverywhereSearch;
use App\Services\RecipeSearch\Strategies\MealDbSearch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Tests for the Strategy pattern behind the recipe search filters. */
class RecipeSearchStrategyTest extends TestCase
{
    use RefreshDatabase;

    public function test_each_filter_selects_its_own_strategy(): void
    {
        $resolver = app(RecipeSearchResolver::class);

        $this->assertInstanceOf(EverywhereSearch::class, $resolver->for('all'));
        $this->assertInstanceOf(CommunitySearch::class, $resolver->for('community'));
        $this->assertInstanceOf(MealDbSearch::class, $resolver->for('online'));
        $this->assertInstanceOf(EverywhereSearch::class, $resolver->for(null));
    }

    public function test_community_search_only_returns_recipes_written_by_cooks(): void
    {
        Meal::factory()->create(['title' => 'Chicken Adobo']);
        Meal::factory()->fromApi('52772')->create(['title' => 'Teriyaki Chicken Casserole']);
        // No Http::fake(): the Community strategy must never call TheMealDB.

        $this->get('/recipes?q=chicken&source=community')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('localResults', 1)
                ->where('localResults.0.title', 'Chicken Adobo')
                ->has('onlineResults', 0)
                ->where('searchedOnline', false));
    }

    public function test_community_search_does_not_fall_back_to_the_api(): void
    {
        $this->get('/recipes?q=handi&source=community')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('localResults', 0)
                ->has('onlineResults', 0)
                ->where('searchedOnline', false));
    }

    public function test_mealdb_search_skips_the_database(): void
    {
        Meal::factory()->create(['title' => 'Chicken Adobo']);
        Http::fake([
            '*search.php*' => Http::response(['meals' => [[
                'idMeal' => '52795', 'strMeal' => 'Chicken Handi',
                'strMealThumb' => 'https://www.themealdb.com/images/media/meals/x.jpg',
                'strCategory' => 'Chicken', 'strArea' => 'Indian',
            ]]]),
        ]);

        $this->get('/recipes?q=chicken&source=online')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('localResults', 0)
                ->has('onlineResults', 1)
                ->where('onlineResults.0.title', 'Chicken Handi')
                ->where('searchedOnline', true));
    }

    public function test_unknown_filter_is_rejected(): void
    {
        $this->get('/recipes?q=chicken&source=everything')->assertSessionHasErrors('source');
    }
}
