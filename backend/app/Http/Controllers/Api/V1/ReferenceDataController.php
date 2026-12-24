<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\Network;
use Illuminate\Http\JsonResponse;

class ReferenceDataController extends Controller
{
    public function assets(): JsonResponse
    {
        $assets = Asset::query()->where('is_active', true)->orderBy('type')->orderBy('symbol')->get()
            ->map(fn (Asset $a) => [
                'id' => $a->id,
                'symbol' => $a->symbol,
                'name' => $a->name,
                'type' => $a->type->value,
                'decimals' => $a->decimals,
            ]);

        return response()->json(['data' => $assets]);
    }

    public function networks(): JsonResponse
    {
        $networks = Network::query()->where('is_active', true)->orderBy('name')->get()
            ->map(fn (Network $n) => ['id' => $n->id, 'slug' => $n->slug, 'name' => $n->name]);

        return response()->json(['data' => $networks]);
    }
}