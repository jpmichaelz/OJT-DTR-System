<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ScanQrRequest;
use App\Http\Resources\ScanResultResource;
use App\Services\Attendance\ScanService;

class ScannerController extends Controller
{
    public function __construct(
        private readonly ScanService $scanService,
    ) {}

    /**
     * Process an intern QR scan at the admin kiosk.
     */
    public function scan(ScanQrRequest $request): ScanResultResource
    {
        $result = $this->scanService->process(
            token: (string) $request->validated('token'),
            admin: $request->user(),
        );

        return new ScanResultResource($result);
    }
}
