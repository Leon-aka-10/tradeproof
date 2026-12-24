<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\WalletRequest;
use App\Http\Resources\WalletResource;
use App\Models\Wallet;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WalletController extends Controller
{
    public function __construct(private AuditLogger $audit) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = $request->user()->wallets()->with('network')->orderBy('label');

        if (! $request->boolean('include_archived')) {
            $query->whereNull('archived_at');
        }

        return WalletResource::collection($query->get());
    }

    public function store(WalletRequest $request): \Illuminate\Http\JsonResponse
    {
        $wallet = $request->user()->wallets()->create($request->validated());
        $wallet->load('network');

        $this->audit->record($request->user(), 'created', 'wallet', $wallet->id, [
            'after' => $request->validated(),
        ]);

        return (new WalletResource($wallet))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $wallet): WalletResource
    {
        $model = $this->owned($request, $wallet);
        $this->authorize('view', $model);

        return new WalletResource($model);
    }

    public function update(WalletRequest $request, string $wallet): WalletResource
    {
        $model = $this->owned($request, $wallet);
        $this->authorize('update', $model);

        $before = $model->only(['label', 'type', 'address', 'network_id']);
        $model->update($request->validated());

        $this->audit->record($request->user(), 'updated', 'wallet', $model->id, [
            'before' => array_map(fn ($v) => $v instanceof \BackedEnum ? $v->value : $v, $before),
            'after' => $request->validated(),
        ]);

        return new WalletResource($model->refresh()->load('network'));
    }

    /** DELETE archives; wallets referenced by legs are never removed. */
    public function destroy(Request $request, string $wallet): WalletResource
    {
        $model = $this->owned($request, $wallet);
        $this->authorize('delete', $model);

        if ($model->archived_at === null) {
            $model->update(['archived_at' => now()]);
            $this->audit->record($request->user(), 'archived', 'wallet', $model->id);
        }

        return new WalletResource($model->refresh()->load('network'));
    }

    private function owned(Request $request, string $id): Wallet
    {
        return $request->user()->wallets()->with('network')->findOrFail($id);
    }
}