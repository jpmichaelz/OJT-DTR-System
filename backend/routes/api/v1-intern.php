<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Intern\QrCodeController;
use Illuminate\Support\Facades\Route;

Route::prefix('intern')
    ->middleware(['auth:sanctum', 'approved', 'role:intern'])
    ->group(function (): void {
        Route::get('/me/qr', [QrCodeController::class, 'show']);
    });
