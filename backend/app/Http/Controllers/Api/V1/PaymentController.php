<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TransactionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ConfirmPaymentRequest;
use App\Http\Requests\Api\V1\DisputePaymentRequest;
use App\Http\Requests\Api\V1\ReconcilePaymentRequest;
use App\Http\Requests\Api\V1\StorePaymentRequest;
use App\Http\Requests\Api\V1\UpdatePaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\CryptoTransaction;
use App\Models\FiatPayment;
use App\Services\PaymentWorkflow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    public function __construct(private PaymentWorkflow $workflow) {}

    public function all(Request $request): AnonymousResourceCollection
    {
        $filter = $request->validate([
            'filter' => [
                'nullable',
                Rule::in(['outstanding', 'drafts', 'confirmed', 'closed', 'all']),
            ],
        ])['filter'] ?? 'outstanding';

        $groups = [
            'outstanding' => [
                'awaiting_payment',
                'payment_evidence_uploaded',
                'awaiting_user_verification',
                'disputed',
            ],
            'drafts' => ['draft'],
            'confirmed' => ['confirmed_by_user'],
            'closed' => ['closed'],
        ];

        $query = $request->user()->fiatPayments()
            ->with(['currency', 'transaction.legs.asset'])
            ->orderByDesc('state_changed_at')
            ->orderByDesc('id');

        if ($filter !== 'all') {
            $query->whereIn('state', $groups[$filter]);
        }

        if ($filter === 'outstanding') {
            $query->whereHas(
                'transaction',
                fn ($q) => $q->where('status', 'recorded')
            );
        }

        return PaymentResource::collection(
            $query->paginate(20)->withQueryString()
        );
    }

    public function index(
        Request $request,
        string $transaction
    ): AnonymousResourceCollection {
        $tx = $request->user()
            ->cryptoTransactions()
            ->findOrFail($transaction);

        $this->authorize('view', $tx);

        return PaymentResource::collection(
            $tx->payment()->with('currency')->get()
        );
    }

    public function store(
        StorePaymentRequest $request,
        string $transaction
    ): JsonResponse {
        $tx = $request->user()
            ->cryptoTransactions()
            ->findOrFail($transaction);

        $this->authorize('update', $tx);

        $payment = $this->workflow->create(
            $request->user(),
            $tx,
            $request->validated(),
            $request->boolean('as_draft')
        );

        return (new PaymentResource($payment))
            ->response()
            ->setStatusCode(201);
    }

    public function update(
        UpdatePaymentRequest $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->update(
                $request->user(),
                $model,
                $request->validated()
            )
        );
    }

    public function submit(
        Request $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->submit($request->user(), $model)
        );
    }

    public function reconcile(
        ReconcilePaymentRequest $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->reconcile(
                $request->user(),
                $model,
                $request->validated()
            )
        );
    }

    public function confirm(
        ConfirmPaymentRequest $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->confirm(
                $request->user(),
                $model,
                $request->validated('note')
            )
        );
    }

    public function dispute(
        DisputePaymentRequest $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->dispute(
                $request->user(),
                $model,
                $request->validated('reason')
            )
        );
    }

    public function close(
        Request $request,
        string $payment
    ): PaymentResource {
        $model = $this->owned($request, $payment);

        return new PaymentResource(
            $this->workflow->close($request->user(), $model)
        );
    }

    /**
     * Retrieve only the authenticated user's payment.
     * Reject changes when its parent transaction is archived.
     */
    private function owned(Request $request, string $id): FiatPayment
    {
        $payment = $request->user()
            ->fiatPayments()
            ->with('currency')
            ->findOrFail($id);

        $this->authorize('update', $payment);

        $transactionStatus = CryptoTransaction::query()
            ->whereKey($payment->crypto_transaction_id)
            ->firstOrFail()
            ->status;

        abort_if(
            $transactionStatus === TransactionStatus::Archived,
            409,
            'Archived records cannot be changed.'
        );

        return $payment;
    }
}
