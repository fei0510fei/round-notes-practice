"""Audit fictional practice records: node tools/records.mjs | python3 tools/audit.py"""

# Copyright (c) Round Notes contributors
# SPDX-License-Identifier: MIT

import json
import sys
from itertools import chain, product
from math import comb
from pathlib import Path


LOG = Path(__file__).resolve().parents[1] / "site" / "rounds.json"
KEY = ("club", "map", "side", "signal", "session")
LANES = "ABC"
GROUPS = tuple(product(("kites", "ash", "pier", "ferry"), ("salt", "kiln"), ("Defense", "Attack")))


def unique_fields(pairs):
    obj = {}
    for field, value in pairs:
        if field in obj:
            raise ValueError(f"Duplicate JSON field {field!r}")
        obj[field] = value
    return obj


def tally(rounds, signal):
    total = 0
    counts = dict.fromkeys(LANES, 0)
    for entry in rounds:
        if not entry["logged"] or (signal == "rifle" and not entry["full"]):
            continue
        total += 1
        early = {lane for tag, lane, second in entry["events"]
                 if tag == signal and 0 <= second <= 30}
        for lane in early:
            counts[lane] += 1
    return total, counts


def limits(hits: int, before: int, after: int) -> list[int]:
    """Invert the Beta(1 + hits, 1 + misses) predictive CDF with integer weights."""
    misses = before - hits
    # Vandermonde's identity gives a common denominator for every possible count.
    denominator = comb(before + after + 1, after)
    cumulative = 0
    bounds = []
    for k in range(after + 1):
        cumulative += comb(hits + k, k) * comb(misses + after - k, after - k)
        if not bounds and 20 * cumulative >= denominator:
            bounds.append(k)
        if 20 * cumulative >= 19 * denominator:
            bounds.append(k)
            return bounds
    raise ArithmeticError("Predictive weights did not reach the upper quantile")


def reference(group, signal, session, logs):
    previous = chain.from_iterable(logs[group, i] for i in range(1, session))
    before, prior = tally(previous, signal)
    after, current = tally(logs[group, session], signal)
    high = max(prior.values())
    leaders = [lane for lane in LANES if prior[lane] == high]
    leader = leaders[0] if len(leaders) == 1 else None
    bounds = limits(high, before, after) if leader else None

    if session - 1 < 2 or before < 16 or after < 6:
        verdict = "thin"
    elif leader is None:
        verdict = "tie"
    elif 2 * high < before:
        verdict = "weak"
    elif current[leader] < bounds[0]:
        verdict = "drop"
    elif current[leader] > bounds[1]:
        verdict = "higher"
    elif 2 * current[leader] >= after:
        verdict = "repeat"
    else:
        verdict = "mixed"

    via = None
    if verdict in ("repeat", "higher"):
        lighter = [lane for lane in LANES
                   if prior[lane] < high and current[lane] < current[leader]]
        via = min(lighter, key=lambda lane: (prior[lane], lane), default=None)

    return {
        "before": before, "after": after, "priorCounts": prior, "nextCounts": current,
        "leader": leader, "limits": bounds, "verdict": verdict, "via": via,
    }


def audit(rows):
    if not isinstance(rows, list):
        raise ValueError("Expected one JSON array on stdin")
    data = json.loads(LOG.read_text(encoding="utf-8"), object_pairs_hook=unique_fields)
    if data["fictional"] is not True or data["schema"] != 1:
        raise ValueError("Expected fictional practice logs in schema 1")
    logs = {}
    for item in data["sessions"]:
        key = ((item["club"], item["map"], item["side"]), item["session"])
        if key in logs:
            raise ValueError(f"Duplicate practice session {key}")
        logs[key] = item["rounds"]
    if logs.keys() != set(product(GROUPS, range(1, 5))):
        raise ValueError("Practice logs must contain all four sessions for each group")

    expected = {
        (*group, signal, session): reference(group, signal, session, logs)
        for group, signal, session in product(GROUPS, ("sensor", "recon", "rifle"), (2, 3, 4))
    }
    seen = set()
    for number, row in enumerate(rows, 1):
        if not isinstance(row, dict) or not all(field in row for field in KEY):
            raise ValueError(f"Row {number} must be an object with keys {KEY}")
        key = tuple(row[field] for field in KEY)
        if not all(isinstance(v, str) for v in key[:-1]) or type(key[-1]) is not int:
            raise ValueError(f"Row {number} has invalid key types: {key}")
        if key in seen:
            raise ValueError(f"Row {number} duplicates {key}")
        if key not in expected:
            raise ValueError(f"Row {number} has unexpected key {key}")
        seen.add(key)
        fields = expected[key]
        extra = row.keys() - KEY - fields.keys()
        if extra:
            raise ValueError(f"{key}: unexpected fields {sorted(extra)}")
        for field, value in fields.items():
            if field not in row:
                raise ValueError(f"{key}: missing field {field}")
            # Plain Python equality treats true and 1 as equal, even inside counts.
            actual = json.dumps(row[field], sort_keys=True)
            wanted = json.dumps(value, sort_keys=True)
            if actual != wanted:
                raise ValueError(f"{key} {field}: expected {wanted}, got {actual}")

    missing = expected.keys() - seen
    if missing or len(rows) != 144:
        raise ValueError(f"Expected 144 rows, got {len(rows)}. Missing: {sorted(missing)}")
    print(f"Verified all {len(rows)} practice records.")


if __name__ == "__main__":
    try:
        audit(json.load(sys.stdin, object_pairs_hook=unique_fields))
    except (ValueError, OSError, KeyError) as error:
        raise SystemExit(f"Audit failed: {error}") from None
