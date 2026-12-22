<?php

namespace Tests\Concerns;

trait ActsAsSpa
{
    protected function spa(): static
    {
        return $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Accept' => 'application/json',
        ]);
    }
}