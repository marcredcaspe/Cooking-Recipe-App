<?php

namespace Database\Factories;

use App\Models\Meal;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Meal>
 */
class MealFactory extends Factory
{
    protected $model = Meal::class;

    public function definition(): array
    {
        return [
            'title' => ucfirst(fake()->words(3, true)),
            'source' => Meal::SOURCE_USER,
            'category' => 'Chicken',
            'area' => 'Filipino',
            'user_id' => User::factory(),
        ];
    }

    public function fromApi(string $id = '52772'): static
    {
        return $this->state(fn () => [
            'meal_id' => $id,
            'source' => Meal::SOURCE_API,
            'user_id' => null,
        ]);
    }
}
