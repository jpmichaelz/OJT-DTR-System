<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\ArrangementController;
use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\InternController;
use App\Http\Controllers\Api\V1\Admin\QrCodeController;
use App\Http\Controllers\Api\V1\Admin\RegistrationController;
use App\Http\Controllers\Api\V1\Admin\ScannerController;
use App\Http\Controllers\Api\V1\Admin\ScheduleController;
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
        Route::get('/interns/{intern}/id-card', [QrCodeController::class, 'idCard']);
        Route::post('/interns/{intern}/qr/replace', [QrCodeController::class, 'replace']);
        Route::post('/interns/{intern}/qr/revoke', [QrCodeController::class, 'revoke']);

        Route::post('/scanner/scan', [ScannerController::class, 'scan']);

        Route::get('/schedules', [ScheduleController::class, 'index']);
        Route::post('/schedules', [ScheduleController::class, 'store']);

        Route::get('/arrangements', [ArrangementController::class, 'index']);
        Route::post('/arrangements', [ArrangementController::class, 'store']);

        // Append-only audit log: read-only endpoint only (no update or delete routes).
        Route::get('/audit-logs', [AuditLogController::class, 'index']);
    });
