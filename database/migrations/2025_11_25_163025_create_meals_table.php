<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Meals: recipes written by users (source = USER) and recipes cached
 * from TheMealDB (source = API).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('Meals', function (Blueprint $table) {
            $table->string('meal_id', 10)->primary();
            $table->string('title', 100)->index();
            $table->string('thumbnail', 255)->nullable();
            $table->enum('source', ['API', 'USER']);
            $table->string('category', 50)->nullable()->index();
            $table->string('area', 50)->nullable();
            $table->string('youtube_url', 255)->nullable();
            $table->string('source_url', 255)->nullable();
            $table->string('user_id', 10)->nullable()->index();
            $table->timestamps();

            $table->foreign('user_id')
                ->references('id')
                ->on('Users')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('Meals');
    }
};
