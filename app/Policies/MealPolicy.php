<?php

namespace App\Policies;

use App\Models\Meal;
use App\Models\User;

/**
 * Only the author of a user-written recipe may change or delete it.
 * Recipes imported from TheMealDB are read-only for everyone.
 */
class MealPolicy
{
    public function update(User $user, Meal $meal): bool
    {
        return $meal->source === Meal::SOURCE_USER && $meal->user_id === $user->id;
    }

    public function delete(User $user, Meal $meal): bool
    {
        return $this->update($user, $meal);
    }
}
