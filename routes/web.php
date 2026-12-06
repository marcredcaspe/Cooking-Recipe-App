<?php

use App\Http\Controllers\MealController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserContentController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web routes
|--------------------------------------------------------------------------
| Public: browsing and reading recipes.
| Signed-in: creating/editing your recipes, favourites, "My Kitchen".
| The old /meal/test, /users, /meals routes were removed: they let any
| signed-in user create users or overwrite other accounts.
*/

// Recipe ids: TheMealDB numeric ids or our own "U" + 9 characters.
Route::pattern('mealId', '[A-Za-z0-9]{1,10}');

Route::get('/', [MealController::class, 'home'])->name('home');
Route::redirect('/welcome', '/');

Route::get('/recipes', [MealController::class, 'index'])
    ->middleware('throttle:60,1')
    ->name('recipes.index');

Route::get('/recipes/random', [MealController::class, 'random'])
    ->middleware('throttle:20,1')
    ->name('recipes.random');

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', [UserContentController::class, 'index'])->name('dashboard');

    Route::get('/recipes/create', [MealController::class, 'create'])->name('recipes.create');
    Route::post('/recipes', [MealController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('recipes.store');
    Route::get('/recipes/{mealId}/edit', [MealController::class, 'edit'])->name('recipes.edit');
    Route::put('/recipes/{mealId}', [MealController::class, 'update'])
        ->middleware('throttle:30,1')
        ->name('recipes.update');
    Route::delete('/recipes/{mealId}', [MealController::class, 'destroy'])->name('recipes.destroy');

    Route::post('/favorites/{mealId}', [UserContentController::class, 'store'])
        ->middleware('throttle:60,1')
        ->name('favorites.store');
    Route::patch('/favorites/{mealId}', [UserContentController::class, 'update'])
        ->middleware('throttle:60,1')
        ->name('favorites.update');
    Route::delete('/favorites/{mealId}', [UserContentController::class, 'destroy'])
        ->middleware('throttle:60,1')
        ->name('favorites.destroy');
});

Route::get('/recipes/{mealId}', [MealController::class, 'show'])
    ->middleware('throttle:120,1')
    ->name('recipes.show');

// Backwards compatible link from the old version of the app.
Route::get('/meal/{mealId}', [MealController::class, 'legacyShow']);

// Uploaded recipe photos (no storage:link needed).
Route::get('/media/{path}', [MediaController::class, 'show'])
    ->where('path', 'recipes/[A-Za-z0-9]{20,64}\.(?:jpg|jpeg|png|webp)')
    ->name('media.show');

require __DIR__.'/auth.php';
