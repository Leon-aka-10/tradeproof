<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdatePasswordRequest;
use Illuminate\Http\Response;

class PasswordController extends Controller
{
    public function __invoke(UpdatePasswordRequest $request): Response
    {
        // The User model's "hashed" cast hashes this value.
        $request->user()->update(['password' => $request->validated('password')]);

        return response()->noContent();
    }
}