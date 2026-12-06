<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    protected $table = 'Users';

    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * Only these can be filled from a request. The primary key is generated
     * server-side so a client can never choose (or overwrite) an account id.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /** @var list<string> */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (User $user) {
            if (empty($user->id)) {
                do {
                    $id = Str::upper(Str::random(10));
                } while (static::whereKey($id)->exists());

                $user->id = $id;
            }
        });
    }

    public function meals(): HasMany
    {
        return $this->hasMany(Meal::class, 'user_id');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(UserFavorite::class, 'user_id');
    }

    public function hasFavorited(string $mealId): bool
    {
        return $this->favorites()->where('meal_id', $mealId)->exists();
    }
}
