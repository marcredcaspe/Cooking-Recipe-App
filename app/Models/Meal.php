<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Meal extends Model
{
    use HasFactory;

    public const SOURCE_API = 'API';

    public const SOURCE_USER = 'USER';

    protected $table = 'Meals';

    protected $primaryKey = 'meal_id';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'meal_id',
        'title',
        'thumbnail',
        'source',
        'category',
        'area',
        'youtube_url',
        'source_url',
        'user_id',
    ];

    /** @var list<string> */
    protected $appends = ['thumbnail_url'];

    /** @var list<string> */
    protected $hidden = ['thumbnail'];

    protected static function booted(): void
    {
        static::creating(function (Meal $meal) {
            if (empty($meal->meal_id)) {
                // "U" prefix keeps user ids apart from TheMealDB's numeric ids.
                do {
                    $id = 'U'.Str::upper(Str::random(9));
                } while (static::whereKey($id)->exists());

                $meal->meal_id = $id;
            }
        });
    }

    /**
     * Public URL for the picture. Uploaded files are stored as a relative
     * path and served through the media route, so no storage:link is needed.
     */
    protected function thumbnailUrl(): Attribute
    {
        return Attribute::get(function () {
            $thumb = $this->attributes['thumbnail'] ?? null;

            if (! $thumb) {
                return null;
            }

            if (Str::startsWith($thumb, ['http://', 'https://'])) {
                return $thumb;
            }

            return route('media.show', ['path' => $thumb], false);
        });
    }

    public function isUploadedThumbnail(): bool
    {
        $thumb = $this->attributes['thumbnail'] ?? null;

        return $thumb && ! Str::startsWith($thumb, ['http://', 'https://']);
    }

    /**
     * Case-insensitive title search with LIKE wildcards escaped.
     */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);

        if ($term === '') {
            return $query;
        }

        // "!" as the escape character works the same on SQLite, MySQL and PostgreSQL.
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $term);

        return $query->whereRaw("LOWER(title) LIKE LOWER(?) ESCAPE '!'", ['%'.$escaped.'%']);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(UserFavorite::class, 'meal_id', 'meal_id');
    }

    public function ingredients(): HasMany
    {
        return $this->hasMany(MealIngredient::class, 'meal_id', 'meal_id')->orderBy('position')->orderBy('id');
    }

    public function steps(): HasMany
    {
        return $this->hasMany(MealStep::class, 'meal_id', 'meal_id')->orderBy('step_number');
    }
}
