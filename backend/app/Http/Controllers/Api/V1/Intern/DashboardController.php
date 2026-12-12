<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Intern;

use App\Http\Controllers\Controller;
use App\Http\Resources\InternDashboardResource;
use App\Models\User;
use App\Services\Attendance\InternDtrService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private readonly InternDtrService $internDtrService,
    ) {}

    public function show(Request $request): InternDashboardResource
    {
        /** @var User $intern */
        $intern = $request->user();

        return new InternDashboardResource($this->internDtrService->getDashboard($intern));
    }
}
