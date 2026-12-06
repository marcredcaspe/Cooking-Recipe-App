<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserFavorite extends Model
{
    protected $table = 'User_Favorites';

    /** The table records when a recipe was saved, but is never "updated". */
    public const UPDATED_AT = null;

    /** @var list<string> */
    protected $fillable = ['user_id', 'meal_id', 'note'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function meal(): BelongsTo
    {
        return $this->belongsTo(Meal::class, 'meal_id', 'meal_id');
    }
}
