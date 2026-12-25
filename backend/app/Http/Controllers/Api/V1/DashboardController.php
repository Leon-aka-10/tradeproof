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
        $base = $request->user()
            ->cryptoTransactions()
            ->where('status', TransactionStatus::Recorded->value);

        $recent = (clone $base)
            ->with([
                'legs.asset',
                'legs.wallet',
                'legs.network',
                'fees.asset',
                'payment.currency',
            ])
            ->withCount('evidence')
            ->orderByDesc('occurred_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        $count = (clone $base)->count();

        $withEvidence = (clone $base)
            ->whereHas('evidence')
            ->count();

        $last = (clone $base)->max('created_at');

        $outstanding = $request->user()
            ->fiatPayments()
            ->whereIn('state', [
                'awaiting_payment',
                'payment_evidence_uploaded',
                'awaiting_user_verification',
                'disputed',
            ])
            ->whereHas(
                'transaction',
                fn ($q) => $q->where('status', 'recorded')
            )
            ->count();

        return response()->json([
            'data' => [
                'transactions_count' => $count,
                'transactions_with_evidence' => $withEvidence,
                'evidence_attached_percent' => $count > 0
                    ? intdiv($withEvidence * 100, $count)
                    : null,
                'outstanding_reconciliations' => $outstanding,
                'last_activity_at' => $last
                    ? CarbonImmutable::parse($last, 'UTC')->toIso8601ZuluString()
                    : null,
                'recent' => TransactionResource::collection($recent)
                    ->resolve($request),
            ],
        ]);
    }
}
