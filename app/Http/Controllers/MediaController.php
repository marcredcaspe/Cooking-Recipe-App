<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Serves uploaded recipe photos from storage/app/public/recipes.
 * Replaces the need for `php artisan storage:link` (which often fails on
 * Windows) and only exposes the recipes folder.
 */
class MediaController extends Controller
{
    public function show(string $path): StreamedResponse
    {
        // Route constraint already limits this to recipes/<random-name>.<ext>,
        // this is a second line of defence against path traversal.
        abort_if(str_contains($path, '..'), 404);
        abort_unless(Storage::disk('public')->exists($path), 404);

        return Storage::disk('public')->response($path, null, [
            'Cache-Control' => 'public, max-age=604800, immutable',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'",
        ]);
    }
}
