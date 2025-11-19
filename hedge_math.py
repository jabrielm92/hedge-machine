"""Core hedge math utilities in Python."""

from __future__ import annotations


def american_to_decimal(a: float) -> float:
    if a == 0:
        raise ValueError("American odds cannot be 0")
    if a > 0:
        return a / 100.0 + 1.0
    return 100.0 / abs(a) + 1.0


def decimal_to_american(d: float) -> float:
    if d <= 1.0:
        raise ValueError("Decimal odds must be > 1.0")
    if d >= 2.0:
        return round((d - 1.0) * 100.0)
    return -round(100.0 / (d - 1.0))


def single_break_even_hedge(stake_a: float, dec_odds_b: float) -> float:
    if stake_a <= 0:
        raise ValueError("stake_a must be > 0")
    if dec_odds_b <= 1.0:
        raise ValueError("dec_odds_b must be > 1.0")
    return stake_a / (dec_odds_b - 1.0)


def single_scenario_profit(stake_a: float, dec_odds_a: float, stake_b: float, dec_odds_b: float) -> tuple[float, float]:
    if stake_a <= 0 or stake_b <= 0:
        raise ValueError("stakes must be > 0")
    if dec_odds_a <= 1.0 or dec_odds_b <= 1.0:
        raise ValueError("decimal odds must be > 1.0")
    profit_a = stake_a * (dec_odds_a - 1.0) - stake_b
    profit_b = stake_b * (dec_odds_b - 1.0) - stake_a
    return profit_a, profit_b
