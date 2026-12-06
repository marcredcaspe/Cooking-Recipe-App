<?php

namespace App\Providers;

use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // One password policy for register and reset (NIST 800-63B style:
        // length matters most; we also require letters and numbers).
        Password::defaults(fn () => Password::min(8)->letters()->numbers()->max(255));

        Vite::prefetch(concurrency: 3);
    }
}
