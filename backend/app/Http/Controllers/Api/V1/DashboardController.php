<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TransactionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $base = $request->user()->cryptoTransactions()->where('status', TransactionStatus::Recorded->value);

        $recent = (clone $base)
            ->with(['legs.asset', 'legs.wallet', 'legs.network', 'fees.asset'])
            ->orderByDesc('occurred_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        $last = (clone $base)->max('created_at');

        return response()->json(['data' => [
            'transactions_count' => (clone $base)->count(),
            'last_activity_at' => $last ? CarbonImmutable::parse($last, 'UTC')->toIso8601ZuluString() : null,
            'recent' => TransactionResource::collection($recent)->resolve($request),
        ]]);
    }
}