<?php

namespace App\Services;

use App\Models\Meal;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Thin, defensive client for TheMealDB (https://www.themealdb.com).
 *
 * - TLS verification stays ON (the old code disabled it).
 * - Every call has a timeout, so a slow API can no longer hang a page
 *   for 30 seconds.
 * - Parameters are passed as query arrays, so user input is URL-encoded.
 * - Failures are logged and return empty results; the UI tells the user
 *   that online recipes are unavailable instead of crashing.
 */
class MealDBService
{
    private const CACHE_MINUTES = 60;

    private bool $lastCallFailed = false;

    public function lastCallFailed(): bool
    {
        return $this->lastCallFailed;
    }

    /**
     * Search TheMealDB by name. Returns lightweight summaries.
     *
     * @return list<array<string, mixed>>
     */
    public function search(string $term): array
    {
        $term = trim($term);
        if ($term === '') {
            return [];
        }

        $meals = $this->cached('search.'.md5(mb_strtolower($term)), 'search.php', ['s' => $term]);

        return array_map(fn (array $m) => $this->summary($m), $meals);
    }

    /**
     * List meals in a category (TheMealDB only returns id, name, picture here).
     *
     * @return list<array<string, mixed>>
     */
    public function byCategory(string $category): array
    {
        $meals = $this->cached('category.'.md5($category), 'filter.php', ['c' => $category]);

        return array_map(fn (array $m) => $this->summary($m + ['strCategory' => $category]), $meals);
    }

    /**
     * Category names, cached for a day.
     *
     * @return list<string>
     */
    public function categories(): array
    {
        $key = 'mealdb.categories';

        if ($cached = Cache::get($key)) {
            return $cached;
        }

        $rows = $this->get('list.php', ['c' => 'list']);
        $names = collect($rows)->pluck('strCategory')->filter()->values()->all();

        if ($names) {
            Cache::put($key, $names, now()->addDay());
        }

        return $names;
    }

    /**
     * Full meal record by id, or null.
     *
     * @return array<string, mixed>|null
     */
    public function find(string $id): ?array
    {
        if (! ctype_digit($id)) {
            return null;
        }

        $meals = $this->cached('meal.'.$id, 'lookup.php', ['i' => $id]);

        return $meals[0] ?? null;
    }

    /**
     * A random full meal record (never cached), or null.
     *
     * @return array<string, mixed>|null
     */
    public function random(): ?array
    {
        return $this->get('random.php')[0] ?? null;
    }

    /**
     * Save (or refresh) an API meal and its ingredients/steps locally so it
     * can be favourited and viewed offline.
     *
     * @param  array<string, mixed>  $api
     */
    public function persist(array $api): Meal
    {
        return DB::transaction(function () use ($api) {
            $meal = Meal::updateOrCreate(
                ['meal_id' => (string) $api['idMeal']],
                [
                    'title' => mb_substr((string) $api['strMeal'], 0, 100),
                    'thumbnail' => $this->safeUrl($api['strMealThumb'] ?? null),
                    'source' => Meal::SOURCE_API,
                    'category' => $api['strCategory'] ?? null,
                    'area' => $api['strArea'] ?? null,
                    'youtube_url' => $this->safeUrl($api['strYoutube'] ?? null),
                    'source_url' => $this->safeUrl($api['strSource'] ?? null),
                    'user_id' => null,
                ]
            );

            $meal->ingredients()->delete();
            $meal->ingredients()->createMany(
                collect($this->ingredients($api))
                    ->map(fn ($text, $i) => ['position' => $i, 'ingredient' => $text])
                    ->all()
            );

            $meal->steps()->delete();
            $meal->steps()->createMany(
                collect($this->steps($api['strInstructions'] ?? ''))
                    ->map(fn ($text, $i) => ['step_number' => $i + 1, 'step_description' => $text])
                    ->all()
            );

            return $meal->fresh(['ingredients', 'steps', 'creator']);
        });
    }

    /**
     * @param  array<string, mixed>  $api
     * @return list<string>
     */
    public function ingredients(array $api): array
    {
        $out = [];
        for ($i = 1; $i <= 20; $i++) {
            $name = trim((string) ($api["strIngredient{$i}"] ?? ''));
            $measure = trim((string) ($api["strMeasure{$i}"] ?? ''));

            if ($name !== '') {
                $out[] = mb_substr(trim("{$measure} {$name}"), 0, 255);
            }
        }

        return $out;
    }

    /**
     * Split TheMealDB's free-text instructions into clean steps, dropping
     * labels such as "STEP 1" or "1." that sit on their own line.
     *
     * @return list<string>
     */
    public function steps(string $instructions): array
    {
        return collect(preg_split('/\r\n|\r|\n/', $instructions) ?: [])
            ->map(function (string $line) {
                $line = str_replace('**', '', trim($line));
                $line = preg_replace('/^(step\s*\d+[:.)-]?|\d+[.)])\s*/i', '', $line) ?? $line;

                return trim($line);
            })
            ->filter(fn (string $line) => $line !== '')
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $m
     * @return array<string, mixed>
     */
    private function summary(array $m): array
    {
        return [
            'meal_id' => (string) $m['idMeal'],
            'title' => (string) $m['strMeal'],
            'thumbnail_url' => $this->safeUrl($m['strMealThumb'] ?? null),
            'category' => $m['strCategory'] ?? null,
            'area' => $m['strArea'] ?? null,
            'source' => Meal::SOURCE_API,
        ];
    }

    private function safeUrl(?string $url): ?string
    {
        $url = trim((string) $url);

        if ($url === '' || ! filter_var($url, FILTER_VALIDATE_URL)) {
            return null;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true) ? mb_substr($url, 0, 255) : null;
    }

    /**
     * @param  array<string, string>  $query
     * @return list<array<string, mixed>>
     */
    private function cached(string $key, string $endpoint, array $query): array
    {
        $key = 'mealdb.'.$key;

        if (Cache::has($key)) {
            return Cache::get($key);
        }

        $meals = $this->get($endpoint, $query);

        // Only cache answers we actually got; never cache an outage.
        if (! $this->lastCallFailed) {
            Cache::put($key, $meals, now()->addMinutes(self::CACHE_MINUTES));
        }

        return $meals;
    }

    /**
     * @param  array<string, string>  $query
     * @return list<array<string, mixed>>
     */
    private function get(string $endpoint, array $query = []): array
    {
        $this->lastCallFailed = false;

        try {
            $response = $this->client()->get($endpoint, $query);

            if (! $response->successful()) {
                $this->lastCallFailed = true;
                Log::warning('TheMealDB request failed', ['endpoint' => $endpoint, 'status' => $response->status()]);

                return [];
            }

            $meals = $response->json('meals');

            return is_array($meals) ? array_values(array_filter($meals, 'is_array')) : [];
        } catch (Throwable $e) {
            $this->lastCallFailed = true;
            Log::warning('TheMealDB unreachable', ['endpoint' => $endpoint, 'error' => $e->getMessage()]);

            return [];
        }
    }

    private function client(): PendingRequest
    {
        $config = config('services.mealdb');

        $client = Http::baseUrl(rtrim($config['base_url'], '/'))
            ->acceptJson()
            ->connectTimeout(4)
            ->timeout($config['timeout'] ?? 8)
            ->retry(2, 250, throw: false);

        if ($bundle = $this->caBundle()) {
            $client = $client->withOptions(['verify' => $bundle]);
        }

        return $client;
    }

    /**
     * Which CA certificates to trust, without ever turning verification off.
     * 1. MEALDB_CA_BUNDLE from .env, if set and present;
     * 2. PHP's own setting (curl.cainfo / openssl.cafile), if it points to a real file;
     * 3. otherwise the Mozilla bundle shipped in storage/certs/cacert.pem.
     * Case 3 fixes "cURL error 60/77" on Windows PHP builds (e.g. from XAMPP)
     * whose php.ini points to a cacert.pem that does not exist.
     */
    private function caBundle(): ?string
    {
        $configured = config('services.mealdb.ca_bundle');
        if ($configured && is_file($configured)) {
            return $configured;
        }

        foreach (['curl.cainfo', 'openssl.cafile'] as $setting) {
            $path = (string) ini_get($setting);
            if ($path !== '') {
                return is_file($path) ? null : $this->shippedBundle();
            }
        }

        // No php.ini setting: Linux/macOS use the system store; Windows needs a file.
        return PHP_OS_FAMILY === 'Windows' ? $this->shippedBundle() : null;
    }

    private function shippedBundle(): ?string
    {
        $path = storage_path('certs/cacert.pem');

        return is_file($path) ? $path : null;
    }
}
