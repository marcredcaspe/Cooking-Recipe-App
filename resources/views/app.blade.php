<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Find, cook and share recipes. Save your favourites and write your own.">
        <meta name="theme-color" content="#d02500">
        <meta name="color-scheme" content="light">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">

        {{-- Link preview for chats and social sites (Open Graph + Twitter card). --}}
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="{{ config('app.name', 'Kusina Recipes') }}">
        <meta property="og:title" content="{{ config('app.name', 'Kusina Recipes') }}">
        <meta property="og:description" content="Find, cook and share recipes. Save your favourites and write your own.">
        <meta property="og:url" content="{{ url()->current() }}">
        <meta property="og:image" content="{{ asset('og-image.png') }}">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:alt" content="A 3D burger on an orange background next to the words Kusina Recipes">
        <meta name="twitter:card" content="summary_large_image">
        <title inertia>{{ config('app.name', 'Kusina Recipes') }}</title>
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body>
        <noscript>
            <p style="padding:1rem;background:#fff4ec;color:#1f1a17;font-family:system-ui,sans-serif">
                This app needs JavaScript turned on to work.
            </p>
        </noscript>
        @inertia
    </body>
</html>
