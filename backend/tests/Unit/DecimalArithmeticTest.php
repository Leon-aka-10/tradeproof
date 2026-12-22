<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

class DecimalArithmeticTest extends TestCase
{
    public function test_bcmath_is_available_and_exact_where_float_is_not(): void
    {
        $this->assertTrue(extension_loaded('bcmath'));

        // Binary floats cannot represent 0.1 + 0.2 exactly; bcmath can.
        $this->assertNotSame(0.3, 0.1 + 0.2);
        $this->assertSame('0.3', bcadd('0.1', '0.2', 1));
    }
}