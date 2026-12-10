<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AttendanceArrangement;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListArrangementsRequest;
use App\Http\Requests\Admin\StoreArrangementRequest;
use App\Http\Resources\AttendanceArrangementResource;
use App\Models\User;
use App\Services\Attendance\ArrangementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ArrangementController extends Controller
{
    public function __construct(
        private readonly ArrangementService $arrangementService,
    ) {}

    public function index(ListArrangementsRequest $request): AnonymousResourceCollection
    {
        $internProfileId = $request->validated('intern_profile_id');
        $perPage = (int) ($request->validated('per_page') ?? 20);

        $arrangements = $this->arrangementService->list(
            internProfileId: $internProfileId !== null ? (int) $internProfileId : null,
            from: $request->validated('from'),
            to: $request->validated('to'),
            perPage: $perPage,
        );

        return AttendanceArrangementResource::collection($arrangements);
    }

    public function store(StoreArrangementRequest $request): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();

        $startDate = (string) $request->validated('start_date');
        $endDate = (string) ($request->validated('end_date') ?? $startDate);
        $arrangement = AttendanceArrangement::from((string) $request->validated('arrangement'));
        $internProfileId = $request->validated('intern_profile_id');

        $saved = $internProfileId !== null
            ? $this->arrangementService->setForDateRange(
                internProfileId: (int) $internProfileId,
                startDate: $startDate,
                endDate: $endDate,
                arrangement: $arrangement,
                admin: $admin,
                reason: $request->validated('reason'),
                ipAddress: $request->ip(),
            )
            : $this->arrangementService->setForSchool(
                school: (string) $request->validated('school'),
                startDate: $startDate,
                endDate: $endDate,
                arrangement: $arrangement,
                admin: $admin,
                reason: $request->validated('reason'),
                ipAddress: $request->ip(),
            );

        return AttendanceArrangementResource::collection($saved)
            ->response()
            ->setStatusCode(201);
    }
}
