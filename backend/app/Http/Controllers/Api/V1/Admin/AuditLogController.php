<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListAuditLogsRequest;
use App\Http\Resources\AuditLogResource;
use App\Services\Audit\AuditLogService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AuditLogController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(ListAuditLogsRequest $request): AnonymousResourceCollection
    {
        $userId = $request->validated('user_id');
        $perPage = (int) ($request->validated('per_page') ?? 20);

        $logs = $this->auditLogService->list(
            action: $request->validated('action'),
            userId: $userId !== null ? (int) $userId : null,
            from: $request->validated('from'),
            to: $request->validated('to'),
            perPage: $perPage,
        );

        return AuditLogResource::collection($logs)->additional([
            'filters' => $this->auditLogService->filterOptions(),
        ]);
    }
}
