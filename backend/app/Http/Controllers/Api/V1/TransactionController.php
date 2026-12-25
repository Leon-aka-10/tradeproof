<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreTransactionRequest;
use App\Http\Requests\Api\V1\UpdateTransactionRequest;
use App\Http\Resources\AuditEventResource;
use App\Http\Resources\TransactionResource;
use App\Models\AuditEvent;
use App\Models\CryptoTransaction;
use App\Services\TransactionRecorder;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TransactionController extends Controller
{
    private const WITH = [
        'legs.asset',
        'legs.wallet',
        'legs.network',
        'fees.asset',
        'payment.currency',
    ];

    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'type' => ['nullable', Rule::enum(TransactionType::class)],
            'status' => ['nullable', Rule::in(['recorded', 'archived', 'all'])],
            'asset_id' => ['nullable', 'string', Rule::exists('assets', 'id')],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'q' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $tz = $request->user()->timezone;

        $query = $request->user()->cryptoTransactions()
            ->with(self::WITH)
            ->withCount('evidence')
            ->orderByDesc('occurred_at')
            ->orderByDesc('id');

        $status = $filters['status'] ?? 'recorded';

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        if (! empty($filters['asset_id'])) {
            $query->whereHas('legs', fn ($q) => $q->where('asset_id', $filters['asset_id']));
        }

        if (! empty($filters['from'])) {
            $query->where(
                'occurred_at',
                '>=',
                CarbonImmutable::parse($filters['from'], $tz)->startOfDay()->utc()
            );
        }

        if (! empty($filters['to'])) {
            $query->where(
                'occurred_at',
                '<=',
                CarbonImmutable::parse($filters['to'], $tz)->endOfDay()->utc()
            );
        }

        if (! empty($filters['q'])) {
            $term = '%'.str_replace(['%', '\_'], ['\\%', '\\\_'], $filters['q']).'%';

            $query->where(function ($w) use ($term) {
                $w->where('reference', 'ilike', $term)
                    ->orWhere('platform', 'ilike', $term)
                    ->orWhere('counterparty', 'ilike', $term)
                    ->orWhere('notes', 'ilike', $term)
                    ->orWhereHas('legs', fn ($l) => $l
                        ->where('tx_hash', 'ilike', $term)
                        ->orWhere('reference', 'ilike', $term));
            });
        }

        return TransactionResource::collection(
            $query->paginate($filters['per_page'] ?? 20)->withQueryString()
        );
    }

    public function store(
        StoreTransactionRequest $request,
        TransactionRecorder $recorder
    ): JsonResponse {
        $key = $request->header('Idempotency-Key');

        if ($key !== null && (strlen($key) < 8 || strlen($key) > 100)) {
            throw ValidationException::withMessages([
                'idempotency_key' => [
                    'The Idempotency-Key header must be 8 to 100 characters.',
                ],
            ]);
        }

        [$tx, $created] = $recorder->create(
            $request->user(),
            $request->payload(),
            $key
        );

        return (new TransactionResource($tx))
            ->response()
            ->setStatusCode($created ? 201 : 200)
            ->header('Idempotent-Replayed', $created ? 'false' : 'true');
    }

    public function show(Request $request, string $transaction): TransactionResource
    {
        $tx = $this->owned($request, $transaction);
        $this->authorize('view', $tx);

        return new TransactionResource($tx);
    }

    public function update(
        UpdateTransactionRequest $request,
        string $transaction,
        TransactionRecorder $recorder
    ): TransactionResource {
        $tx = $this->owned($request, $transaction);
        $this->authorize('update', $tx);

        abort_if(
            $tx->status === TransactionStatus::Archived,
            409,
            'Archived records cannot be edited.'
        );

        return new TransactionResource(
            $recorder->update($request->user(), $tx, $request->payload())
        );
    }

    /** DELETE archives the record; history is never removed. */
    public function destroy(
        Request $request,
        string $transaction,
        TransactionRecorder $recorder
    ): TransactionResource {
        $tx = $this->owned($request, $transaction);
        $this->authorize('delete', $tx);

        return new TransactionResource(
            $recorder->archive($request->user(), $tx)
        );
    }

    public function timeline(
        Request $request,
        string $transaction
    ): AnonymousResourceCollection {
        $tx = $this->owned($request, $transaction);
        $this->authorize('view', $tx);

        $events = AuditEvent::query()
            ->where('user_id', $request->user()->id)
            ->where(function ($q) use ($tx) {
                $q->where('context_id', $tx->id)
                    ->orWhere(fn ($w) => $w
                        ->where('subject_type', 'crypto_transaction')
                        ->where('subject_id', $tx->id));
            })
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();

        return AuditEventResource::collection($events);
    }

    /** Fetching through the owner makes another user's record a plain 404. */
    private function owned(Request $request, string $id): CryptoTransaction
    {
        return $request->user()
            ->cryptoTransactions()
            ->with(self::WITH)
            ->withCount('evidence')
            ->findOrFail($id);
    }
}
