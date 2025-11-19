import math
from hedge_math import american_to_decimal, decimal_to_american, single_break_even_hedge, single_scenario_profit


def test_american_to_decimal_positive():
    assert american_to_decimal(100) == 2.0
    assert american_to_decimal(200) == 3.0


def test_american_to_decimal_negative():
    d = american_to_decimal(-150)
    assert math.isclose(d, 100.0 / 150.0 + 1.0, rel_tol=1e-9)


def test_decimal_to_american():
    assert decimal_to_american(2.0) == 100
    assert decimal_to_american(1.5) == -200


def test_single_break_even_hedge():
    stake_a = 100.0
    dec_b = 2.25
    hedge = single_break_even_hedge(stake_a, dec_b)
    assert math.isclose(hedge, 80.0, rel_tol=1e-9)
    profit_a, profit_b = single_scenario_profit(stake_a, 2.0, hedge, dec_b)
    assert math.isclose(profit_b, 0.0, abs_tol=1e-6)
