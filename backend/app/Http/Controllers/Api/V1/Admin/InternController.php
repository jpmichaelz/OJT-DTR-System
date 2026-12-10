<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AccountStatus;
use App\Enums\OjtStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListInternsRequest;
use App\Http\Requests\Admin\UpdateInternRequest;
use App\Http\Requests\Admin\UpdateInternStatusRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\InternService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class InternController extends Controller
{
    public function __construct(
        private readonly InternService $internService,
    ) {}

    public function index(ListInternsRequest $request): AnonymousResourceCollection
    {
        $accountStatus = $request->validated('account_status');
        $ojtStatus = $request->validated('ojt_status');
        $perPage = (int) ($request->validated('per_page') ?? 15);

        $interns = $this->internService->list(
            search: $request->validated('search'),
            accountStatus: $accountStatus !== null ? AccountStatus::from($accountStatus) : null,
            ojtStatus: $ojtStatus !== null ? OjtStatus::from($ojtStatus) : null,
            perPage: $perPage,
        );

        return UserResource::collection($interns);
    }

    public function show(User $intern): UserResource
    {
        return new UserResource($this->internService->find($intern));
    }

    public function update(UpdateInternRequest $request, User $intern): UserResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $updated = $this->internService->update(
            intern: $intern,
            data: $request->validated(),
            admin: $admin,
            ipAddress: $request->ip(),
        );

        return new UserResource($updated);
    }

    public function updateStatus(UpdateInternStatusRequest $request, User $intern): UserResource
    {
        /** @var User $admin */
        $admin = $request->user();

        $updated = $this->internService->updateStatus(
            intern: $intern,
            status: AccountStatus::from((string) $request->validated('account_status')),
            admin: $admin,
            reason: $request->validated('reason'),
            ipAddress: $request->ip(),
        );

        return new UserResource($updated);
    }
}
