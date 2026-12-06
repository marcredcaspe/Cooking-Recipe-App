<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validates the create/edit recipe form. Accepts ingredients and steps as
 * arrays (new UI) or as one-item-per-line text (old UI).
 */
class RecipeRequest extends FormRequest
{
    public const CATEGORIES = [
        'Beef', 'Breakfast', 'Chicken', 'Dessert', 'Goat', 'Lamb', 'Miscellaneous',
        'Pasta', 'Pork', 'Seafood', 'Side', 'Starter', 'Vegan', 'Vegetarian',
    ];

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'title' => is_string($this->title) ? trim($this->title) : $this->title,
            'ingredients' => $this->cleanList($this->input('ingredients')),
            'steps' => $this->cleanList($this->input('steps')),
            'remove_thumbnail' => $this->boolean('remove_thumbnail'),
            'thumbnail_url' => $this->filled('thumbnail_url') ? trim((string) $this->thumbnail_url) : null,
            'youtube_url' => $this->filled('youtube_url') ? trim((string) $this->youtube_url) : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:100'],
            'category' => ['nullable', 'string', Rule::in(self::CATEGORIES)],
            'area' => ['nullable', 'string', 'max:50', 'regex:/^[\pL\s\-]+$/u'],
            'thumbnail' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=4000,max_height=4000'],
            'thumbnail_url' => ['nullable', 'string', 'max:255', 'url:https,http'],
            'remove_thumbnail' => ['boolean'],
            'youtube_url' => ['nullable', 'string', 'max:255', 'url:https', 'regex:/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i'],
            'ingredients' => ['required', 'array', 'min:1', 'max:50'],
            'ingredients.*' => ['required', 'string', 'max:255'],
            'steps' => ['required', 'array', 'min:1', 'max:50'],
            'steps.*' => ['required', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'ingredients.required' => 'Add at least one ingredient.',
            'steps.required' => 'Add at least one step.',
            'thumbnail.max' => 'The photo must be 2 MB or smaller.',
            'thumbnail.image' => 'The photo must be a JPG, PNG or WebP image.',
            'thumbnail.mimes' => 'The photo must be a JPG, PNG or WebP image.',
            'thumbnail_url.url' => 'Enter a full web address that starts with http:// or https://.',
            'youtube_url.regex' => 'Enter a YouTube link (youtube.com or youtu.be).',
            'youtube_url.url' => 'Enter a YouTube link that starts with https://.',
            'area.regex' => 'Cuisine can only contain letters, spaces and dashes.',
        ];
    }

    public function attributes(): array
    {
        return [
            'thumbnail' => 'photo',
            'thumbnail_url' => 'photo link',
            'youtube_url' => 'video link',
            'area' => 'cuisine',
            'ingredients.*' => 'ingredient',
            'steps.*' => 'step',
        ];
    }

    /**
     * @return list<string>
     */
    private function cleanList(mixed $value): array
    {
        $items = is_array($value) ? $value : preg_split('/\r\n|\r|\n/', (string) $value);

        return collect($items ?: [])
            ->map(fn ($item) => is_scalar($item) ? trim((string) $item) : '')
            ->filter(fn ($item) => $item !== '')
            ->values()
            ->all();
    }
}
