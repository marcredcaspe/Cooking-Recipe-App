<?php

namespace Tests\Feature;

use App\Models\Meal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RecipeTest extends TestCase
{
    use RefreshDatabase;

    private function validRecipe(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Chicken Inasal',
            'category' => 'Chicken',
            'area' => 'Filipino',
            'ingredients' => ['1 kg chicken', '', '1/2 cup calamansi juice'],
            'steps' => ['Marinate overnight.', 'Grill over charcoal.'],
        ], $overrides);
    }

    public function test_guests_can_read_a_recipe(): void
    {
        $meal = Meal::factory()->create();

        $this->get("/recipes/{$meal->meal_id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Recipes/Show')
                ->where('meal.meal_id', $meal->meal_id)
                ->where('can.update', false));
    }

    public function test_guests_cannot_create_recipes(): void
    {
        $this->get('/recipes/create')->assertRedirect('/login');
        $this->post('/recipes', $this->validRecipe())->assertRedirect('/login');
    }

    public function test_a_cook_can_create_a_recipe_and_blank_lines_are_ignored(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/recipes', $this->validRecipe());

        $meal = Meal::where('title', 'Chicken Inasal')->firstOrFail();
        $response->assertRedirect("/recipes/{$meal->meal_id}");

        $this->assertSame($user->id, $meal->user_id);
        $this->assertSame('USER', $meal->source);
        $this->assertCount(2, $meal->ingredients);
        $this->assertSame(['Marinate overnight.', 'Grill over charcoal.'], $meal->steps->pluck('step_description')->all());
    }

    public function test_recipe_requires_ingredients_and_steps(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/recipes', $this->validRecipe(['ingredients' => ['', ' '], 'steps' => []]))
            ->assertSessionHasErrors(['ingredients', 'steps']);
    }

    public function test_only_http_links_are_accepted_for_photos(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/recipes', $this->validRecipe(['thumbnail_url' => 'javascript:alert(1)']))
            ->assertSessionHasErrors('thumbnail_url');
    }

    public function test_photo_upload_is_stored_and_served(): void
    {
        if (! function_exists('imagecreatetruecolor')) {
            $this->markTestSkipped('The GD extension is needed to fake images.');
        }

        Storage::fake('public');
        $user = User::factory()->create();

        $this->actingAs($user)->post('/recipes', $this->validRecipe([
            'thumbnail' => UploadedFile::fake()->image('dish.jpg', 600, 400),
        ]));

        $meal = Meal::firstOrFail();
        $path = $meal->getAttributes()['thumbnail'];
        Storage::disk('public')->assertExists($path);

        $this->get($meal->thumbnail_url)->assertOk();
    }

    public function test_non_images_are_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/recipes', $this->validRecipe([
                'thumbnail' => UploadedFile::fake()->create('evil.php', 10, 'application/x-php'),
            ]))
            ->assertSessionHasErrors('thumbnail');
    }

    public function test_the_author_can_update_and_delete(): void
    {
        $meal = Meal::factory()->create();
        $author = $meal->creator;

        $this->actingAs($author)
            ->put("/recipes/{$meal->meal_id}", $this->validRecipe(['title' => 'Better Inasal']))
            ->assertRedirect("/recipes/{$meal->meal_id}");
        $this->assertSame('Better Inasal', $meal->fresh()->title);

        $this->actingAs($author)->delete("/recipes/{$meal->meal_id}")->assertRedirect('/dashboard');
        $this->assertModelMissing($meal);
    }

    public function test_other_users_cannot_edit_or_delete_someone_elses_recipe(): void
    {
        $meal = Meal::factory()->create();
        $intruder = User::factory()->create();

        $this->actingAs($intruder)->get("/recipes/{$meal->meal_id}/edit")->assertForbidden();
        $this->actingAs($intruder)->put("/recipes/{$meal->meal_id}", $this->validRecipe())->assertForbidden();
        $this->actingAs($intruder)->delete("/recipes/{$meal->meal_id}")->assertForbidden();
        $this->assertModelExists($meal);
    }

    public function test_api_recipes_are_read_only(): void
    {
        $meal = Meal::factory()->fromApi()->create();

        $this->actingAs(User::factory()->create())
            ->get("/recipes/{$meal->meal_id}/edit")
            ->assertForbidden();
    }

    public function test_search_checks_the_database_first_and_skips_the_api_when_found(): void
    {
        Meal::factory()->create(['title' => 'Chicken Adobo']);
        // No Http::fake(): any call to TheMealDB would fail the test.

        $this->get('/recipes?q=adobo')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Recipes/Index')
                ->has('localResults', 1)
                ->has('onlineResults', 0)
                ->where('searchedOnline', false));
    }

    public function test_search_falls_back_to_the_api_when_the_database_has_nothing(): void
    {
        Http::fake([
            '*search.php*' => Http::response(['meals' => [[
                'idMeal' => '52795', 'strMeal' => 'Chicken Handi',
                'strMealThumb' => 'https://www.themealdb.com/images/media/meals/x.jpg',
                'strCategory' => 'Chicken', 'strArea' => 'Indian',
            ]]]),
        ]);

        $this->get('/recipes?q=handi')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('localResults', 0)
                ->has('onlineResults', 1)
                ->where('onlineResults.0.title', 'Chicken Handi')
                ->where('searchedOnline', true)
                ->where('onlineUnavailable', false));
    }

    public function test_nothing_found_anywhere_offers_to_add_the_recipe(): void
    {
        Http::fake(['*' => Http::response(['meals' => null])]);

        $this->get('/recipes?q=lola%27s%20secret%20kare-kare')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('localResults', 0)->has('onlineResults', 0));

        $this->actingAs(User::factory()->create())
            ->get('/recipes/create?title=Kare-kare')
            ->assertInertia(fn (Assert $page) => $page->component('Recipes/Form')->where('suggestedTitle', 'Kare-kare'));
    }

    public function test_search_still_works_when_the_api_is_down(): void
    {
        Http::fake(['*' => Http::response('down', 500)]);

        $this->get('/recipes?q=soup')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('onlineUnavailable', true));
    }

    public function test_opening_an_online_recipe_saves_it_locally(): void
    {
        Http::fake([
            '*lookup.php*' => Http::response(['meals' => [[
                'idMeal' => '52772', 'strMeal' => 'Teriyaki Chicken Casserole',
                'strMealThumb' => 'https://www.themealdb.com/images/media/meals/y.jpg',
                'strCategory' => 'Chicken', 'strArea' => 'Japanese',
                'strInstructions' => "STEP 1\r\nPreheat oven.\r\n2. Mix sauce.",
                'strIngredient1' => 'soy sauce', 'strMeasure1' => '3/4 cup',
                'strYoutube' => 'https://www.youtube.com/watch?v=4aZr5hZXP_s',
            ]]]),
        ]);

        $this->get('/recipes/52772')->assertOk();

        $meal = Meal::with(['ingredients', 'steps'])->findOrFail('52772');
        $this->assertSame('API', $meal->source);
        $this->assertSame(['Preheat oven.', 'Mix sauce.'], $meal->steps->pluck('step_description')->all());
        $this->assertSame('3/4 cup soy sauce', $meal->ingredients->first()->ingredient);
    }

    public function test_unknown_recipe_shows_404(): void
    {
        Http::fake(['*' => Http::response(['meals' => null])]);

        $this->get('/recipes/99999999')->assertNotFound();
    }

    public function test_random_recipe_falls_back_when_offline(): void
    {
        Http::fake(['*' => Http::response('down', 503)]);
        $meal = Meal::factory()->create();

        $this->get('/recipes/random')->assertRedirect("/recipes/{$meal->meal_id}");
    }
}
