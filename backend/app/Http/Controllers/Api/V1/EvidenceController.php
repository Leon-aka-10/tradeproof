<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UploadEvidenceRequest;
use App\Http\Resources\EvidenceResource;
use App\Models\EvidenceFile;
use App\Services\EvidenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EvidenceController extends Controller
{
    public function index(Request $request, string $transaction): AnonymousResourceCollection
    {
        $tx = $request->user()->cryptoTransactions()->findOrFail($transaction);
        $this->authorize('view', $tx);

        return EvidenceResource::collection(
            $tx->evidence()->orderByDesc('created_at')->orderByDesc('id')->paginate(20)
        );
    }

    public function store(UploadEvidenceRequest $request, string $transaction, EvidenceService $service): JsonResponse
    {
        $tx = $request->user()->cryptoTransactions()->findOrFail($transaction);
        $this->authorize('update', $tx);

        $payment = $request->filled('payment_id')
            ? $request->user()->fiatPayments()->with('currency')->findOrFail($request->input('payment_id'))
            : null;

        $evidence = $service->store($request->user(), $tx, $request->file('file'), $payment);

        return (new EvidenceResource($evidence))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $evidence): EvidenceResource
    {
        return new EvidenceResource($this->owned($request, $evidence));
    }

    /** Streams the file to its owner only. There is no public URL. */
    public function file(Request $request, string $evidence): StreamedResponse
    {
        $model = $this->owned($request, $evidence);
        $disk = Storage::disk($model->disk);
        abort_unless($disk->exists($model->path), 404);

        return $disk->response(
            $model->path,
            $model->original_name,
            [
                'Content-Type' => $model->mime_type,
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ],
            $request->boolean('download') ? 'attachment' : 'inline'
        );
    }

    public function destroy(Request $request, string $evidence, EvidenceService $service): Response
    {
        $model = $this->owned($request, $evidence);
        $this->authorize('delete', $model);

        $service->delete($request->user(), $model);

        return response()->noContent();
    }

    private function owned(Request $request, string $id): EvidenceFile
    {
        $model = $request->user()->evidenceFiles()->with(['transaction', 'payment'])->findOrFail($id);
        $this->authorize('view', $model);

        return $model;
    }
}