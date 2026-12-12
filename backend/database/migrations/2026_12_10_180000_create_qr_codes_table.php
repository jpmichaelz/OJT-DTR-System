<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the qr_codes table storing revocable opaque tokens per intern.
     */
    public function up(): void
    {
        Schema::create('qr_codes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('intern_profile_id')->constrained('intern_profiles')->cascadeOnDelete();
            $table->string('token', 64)->unique();
            $table->foreignId('issued_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('issued_at');
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('revoke_reason')->nullable();
            $table->timestamps();

            $table->index(['intern_profile_id', 'revoked_at']);
        });
    }

    /**
     * Drop the qr_codes table.
     */
    public function down(): void
    {
        Schema::dropIfExists('qr_codes');
    }
};
