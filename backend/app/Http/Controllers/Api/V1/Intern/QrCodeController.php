<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Intern;

use App\Http\Controllers\Controller;
use App\Http\Resources\IdCardResource;
use App\Models\User;
use App\Services\Qr\QrCodeService;
use Illuminate\Http\Request;

class QrCodeController extends Controller
{
    public function __construct(
        private readonly QrCodeService $qrCodeService,
    ) {}

    public function show(Request $request): IdCardResource
    {
        /** @var User $intern */
        $intern = $request->user();

        $profile = $this->qrCodeService->getOwnQr($intern);

        return new IdCardResource($profile);
    }
}
