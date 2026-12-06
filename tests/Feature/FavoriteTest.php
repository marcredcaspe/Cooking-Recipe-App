<?php

namespace Tests\Feature;

use App\Models\Meal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FavoriteTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_cook_can_save_and_remove_a_favorite(): void
    {
        $user = User::factory()->create();
        $meal = Meal::factory()->create();

        $this->actingAs($user)->post("/favorites/{$meal->meal_id}")->assertRedirect();
        $this->actingAs($user)->post("/favorites/{$meal->meal_id}"); // double click is harmless
        $this->assertSame(1, $user->favorites()->count());

        $this->actingAs($user)
            ->get('/dashboard?tab=favorites')
            ->assertInertia(fn (Assert $page) => $page->component('Dashboard')->has('favorites', 1));

        $this->actingAs($user)->delete("/favorites/{$meal->meal_id}")->assertRedirect();
        $this->assertSame(0, $user->favorites()->count());
    }

    public function test_a_cook_can_add_edit_and_clear_a_note_on_a_favorite(): void
    {
        $user = User::factory()->create();
        $meal = Meal::factory()->create();
        $this->actingAs($user)->post("/favorites/{$meal->meal_id}");

        $this->actingAs($user)
            ->patch("/favorites/{$meal->meal_id}", ['note' => 'Less salt next time'])
            ->assertRedirect();
        $this->assertSame('Less salt next time', $user->favorites()->first()->note);

        $this->actingAs($user)->patch("/favorites/{$meal->meal_id}", ['note' => '  ']);
        $this->assertNull($user->favorites()->first()->note);
    }

    public function test_you_cannot_edit_a_note_on_a_recipe_you_did_not_save(): void
    {
        $meal = Meal::factory()->create();

        $this->actingAs(User::factory()->create())
            ->patch("/favorites/{$meal->meal_id}", ['note' => 'hi'])
            ->assertNotFound();
    }

    public function test_guests_cannot_save_favorites(): void
    {
        $meal = Meal::factory()->create();

        $this->post("/favorites/{$meal->meal_id}")->assertRedirect('/login');
    }
}
