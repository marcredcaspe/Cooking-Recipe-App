<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Adds remember_token for databases created before the Users migration
     * included it. New databases already have the column, so this skips.
     */
    public function up(): void
    {
        if (Schema::hasColumn('Users', 'remember_token')) {
            return;
        }

        Schema::table('Users', function (Blueprint $table) {
            $table->rememberToken()->nullable()->after('password');
        });
    }

    /**
     * Nothing to undo: the column belongs to the Users table migration.
     */
    public function down(): void
    {
        //
    }
};
