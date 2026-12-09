<?php

declare(strict_types=1);

namespace App\Exceptions\Auth;

use App\Enums\AccountStatus;
use Exception;
use Illuminate\Http\JsonResponse;

class AccountNotApprovedException extends Exception
{
    public function __construct(public readonly AccountStatus $status)
    {
        parent::__construct(match ($status) {
            AccountStatus::Pending => 'Your registration is pending administrator approval.',
            AccountStatus::Rejected => 'Your registration was rejected. Please contact an administrator.',
            AccountStatus::Disabled => 'Your account has been disabled. Please contact an administrator.',
            AccountStatus::Active => 'Account is active.',
        });
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'account_status' => $this->status->value,
        ], 403);
    }
}
