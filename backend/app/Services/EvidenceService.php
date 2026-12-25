<?php

namespace App\Services;

use App\Enums\TransactionStatus;
use App\Models\CryptoTransaction;
use App\Models\EvidenceFile;
use App\Models\FiatPayment;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

final class EvidenceService
{
    private const EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'application/pdf' => 'pdf',
    ];

    public function __construct(private AuditLogger $audit, private PaymentWorkflow $payments) {}

    public function store(User $user, CryptoTransaction $tx, UploadedFile $file, ?FiatPayment $payment): EvidenceFile
    {
        abort_if($tx->status === TransactionStatus::Archived, 409, 'Archived records cannot be changed.');

        if ($payment !== null) {
            abort_if($payment->crypto_transaction_id !== $tx->id, 422, 'That payment belongs to a different transaction.');
            abort_unless($payment->state->isEditable(), 409, 'Evidence on a confirmed or closed payment is locked.');
        }

        $max = (int) config('tradeproof.evidence.max_files_per_transaction');
        if ($tx->evidence()->count() >= $max) {
            throw ValidationException::withMessages([
                'file' => ["A transaction can hold at most {$max} evidence files."],
            ]);
        }

        // Detected from the file content, never from the client-supplied type.
        $mime = (string) $file->getMimeType();
        $extension = self::EXTENSIONS[$mime] ?? null;
        abort_if($extension === null, 422, 'This file type is not accepted.');

        $disk = (string) config('tradeproof.evidence.disk');
        $sha256 = hash_file('sha256', $file->getRealPath());
        $path = Storage::disk($disk)->putFileAs((string) $user->id, $file, Str::ulid().'.'.$extension);

        try {
            return DB::transaction(function () use ($user, $tx, $file, $payment, $mime, $sha256, $disk, $path) {
                $evidence = $user->evidenceFiles()->create([
                    'crypto_transaction_id' => $tx->id,
                    'fiat_payment_id' => $payment?->id,
                    'original_name' => $this->cleanName($file->getClientOriginalName()),
                    'mime_type' => $mime,
                    'size_bytes' => $file->getSize(),
                    'sha256' => $sha256,
                    'disk' => $disk,
                    'path' => $path,
                ]);

                $this->audit->record($user, 'uploaded', 'evidence_file', $evidence->id, [
                    'after' => $this->metadata($evidence),
                ], $tx->id);

                if ($payment !== null) {
                    $this->payments->evidenceAdded($user, $payment);
                }

                return $evidence;
            });
        } catch (Throwable $e) {
            Storage::disk($disk)->delete($path);
            throw $e;
        }
    }

    public function delete(User $user, EvidenceFile $evidence): void
    {
        $tx = $evidence->transaction;
        abort_if($tx->status === TransactionStatus::Archived, 409, 'Archived records cannot be changed.');

        $payment = $evidence->payment;
        if ($payment !== null) {
            abort_unless($payment->state->isEditable(), 409, 'Evidence on a confirmed or closed payment is locked.');
        }

        $metadata = $this->metadata($evidence);
        $disk = $evidence->disk;
        $path = $evidence->path;

        DB::transaction(function () use ($user, $evidence, $payment, $metadata) {
            $evidence->delete();

            $this->audit->record($user, 'deleted', 'evidence_file', $evidence->id, [
                'before' => $metadata,
            ], $evidence->crypto_transaction_id);

            if ($payment !== null) {
                $this->payments->evidenceRemoved($user, $payment);
            }
        });

        Storage::disk($disk)->delete($path);
    }

    private function metadata(EvidenceFile $e): array
    {
        return [
            'original_name' => $e->original_name,
            'mime_type' => $e->mime_type,
            'size_bytes' => (int) $e->size_bytes,
            'sha256' => $e->sha256,
            'payment_id' => $e->fiat_payment_id,
        ];
    }

    private function cleanName(string $name): string
    {
        $name = basename(str_replace('\\', '/', $name));
        $name = preg_replace('/[\x00-\x1F\x7F]/u', '', $name) ?? '';

        return Str::limit($name !== '' ? $name : 'evidence', 255, '');
    }
}