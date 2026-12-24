<?php

namespace Tests\Unit;

use App\Support\Decimal;
use PHPUnit\Framework\TestCase;

class DecimalTest extends TestCase
{
    public function test_arithmetic_is_exact(): void
    {
        $this->assertSame('0.300000000000000000', Decimal::add('0.1', '0.2'));
        $this->assertSame('0.000000000000000001', Decimal::sub('0.000000000000000002', '0.000000000000000001'));
        $this->assertSame('2.500000000000000000', Decimal::mul('100', '0.025'));
    }

    public function test_comparison_and_positivity(): void
    {
        $this->assertSame(0, Decimal::cmp('1.0', '1.000000'));
        $this->assertSame(1, Decimal::cmp('0.000000000000000001', '0'));
        $this->assertTrue(Decimal::isPositive('0.01'));
        $this->assertFalse(Decimal::isPositive('0.000'));
    }

    public function test_format_validation(): void
    {
        foreach (['0', '1', '100.5', '0.000000000000000001', str_repeat('9', 20)] as $ok) {
            $this->assertTrue(Decimal::isValid($ok), $ok);
        }
        foreach (['', '.5', '1.', '-1', '1e5', '1,5', 'abc', str_repeat('9', 21), '1.0000000000000000001'] as $bad) {
            $this->assertFalse(Decimal::isValid($bad), $bad);
        }
    }

    public function test_scale_and_trim(): void
    {
        $this->assertSame(0, Decimal::scaleOf('100'));
        $this->assertSame(3, Decimal::scaleOf('1.250'));
        $this->assertSame('100', Decimal::trim('100.000000000000000000'));
        $this->assertSame('0.025', Decimal::trim('0.025000000000000000'));
        $this->assertSame('0', Decimal::trim('0.000'));
        $this->assertSame('100', Decimal::trim('100'));
    }
}