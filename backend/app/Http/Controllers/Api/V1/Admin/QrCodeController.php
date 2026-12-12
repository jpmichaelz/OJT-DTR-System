<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReplaceQrCodeRequest;
use App\Http\Requests\Admin\RevokeQrCodeRequest;
use App\Http\Resources\IdCardResource;
use App\Http\Resources\QrCodeResource;
use App\Models\User;
use App\Services\Qr\QrCodeService;

class QrCodeController extends Controller
{
    public function __construct(
        private readonly QrCodeService $qrCodeService,
    ) {}

    public function idCard(User $intern): IdCardResource
    {
        $profile = $this->qrCodeService->getIdCard($intern);

        return new IdCardResource($profile);
    }

    public function replace(ReplaceQrCodeRequest $request, User $intern): QrCodeResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $qrCode = $this->qrCodeService->replace(
            intern: $intern,
            admin: $admin,
            reason: (string) $request->validated('reason'),
            ipAddress: $request->ip(),
        );

        return new QrCodeResource($qrCode);
    }

    public function revoke(RevokeQrCodeRequest $request, User $intern): QrCodeResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $qrCode = $this->qrCodeService->revoke(
            intern: $intern,
            admin: $admin,
            reason: (string) $request->validated('reason'),
            ipAddress: $request->ip(),
        );

        return new QrCodeResource($qrCode);
    }
}
