<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Exceptions\Auth\AccountNotApprovedException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountApproved
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isActive()) {
            if ($user) {
                throw new AccountNotApprovedException($user->account_status);
            }

            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return $next($request);
    }
}
