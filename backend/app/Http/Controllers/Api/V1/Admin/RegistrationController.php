<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AccountStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\ListRegistrationsRequest;
use App\Http\Requests\RejectRegistrationRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\RegistrationService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RegistrationController extends Controller
{
    public function __construct(
        private readonly RegistrationService $registrationService,
    ) {}

    public function index(ListRegistrationsRequest $request): AnonymousResourceCollection
    {
        $status = $request->validated('status');
        $perPage = (int) ($request->validated('per_page') ?? 15);

        $registrations = $this->registrationService->list(
            status: $status !== null ? AccountStatus::from($status) : null,
            perPage: $perPage,
        );

        return UserResource::collection($registrations);
    }

    public function approve(Request $request, User $user): UserResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $approved = $this->registrationService->approve(
            user: $user,
            admin: $admin,
            ipAddress: $request->ip(),
        );

        return new UserResource($approved);
    }

    public function reject(RejectRegistrationRequest $request, User $user): UserResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $rejected = $this->registrationService->reject(
            user: $user,
            admin: $admin,
            reason: (string) $request->validated('reason'),
            ipAddress: $request->ip(),
        );

        return new UserResource($rejected);
    }
}
