<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Data every page receives. Only the fields the UI needs are shared,
     * so nothing sensitive (password hash, tokens) can leak to the browser.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'auth' => [
                'user' => $user ? $user->only(['id', 'name', 'email']) : null,
            ],
            'flash' => function () use ($request) {
                $session = $request->session();
                $message = null;

                foreach (['success', 'error', 'info'] as $type) {
                    if ($session->has($type)) {
                        $message = ['type' => $type, 'text' => (string) $session->get($type)];
                        break;
                    }
                }

                // A fresh id makes the toast re-appear even if the text repeats.
                return $message ? $message + ['id' => uniqid('', true)] : null;
            },
        ];
    }
}
