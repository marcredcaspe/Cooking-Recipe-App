<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealStep extends Model
{
    protected $table = 'Meal_Steps';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['meal_id', 'step_number', 'step_description'];

    public function meal(): BelongsTo
    {
        return $this->belongsTo(Meal::class, 'meal_id', 'meal_id');
    }
}
