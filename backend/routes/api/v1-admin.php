<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\InternController;
use App\Http\Controllers\Api\V1\Admin\RegistrationController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'approved', 'role:admin'])
    ->group(function (): void {
        Route::get('/registrations', [RegistrationController::class, 'index']);
        Route::post('/registrations/{user}/approve', [RegistrationController::class, 'approve']);
        Route::post('/registrations/{user}/reject', [RegistrationController::class, 'reject']);

        Route::get('/interns', [InternController::class, 'index']);
        Route::get('/interns/{intern}', [InternController::class, 'show']);
        Route::patch('/interns/{intern}', [InternController::class, 'update']);
        Route::patch('/interns/{intern}/status', [InternController::class, 'updateStatus']);
    });
