<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealIngredient extends Model
{
    protected $table = 'Meal_Ingredients';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['meal_id', 'position', 'ingredient'];

    public function meal(): BelongsTo
    {
        return $this->belongsTo(Meal::class, 'meal_id', 'meal_id');
    }
}
