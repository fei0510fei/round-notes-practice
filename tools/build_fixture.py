"""Generate fictional practice logs. No outside data, coordinates, or model calls."""

import argparse
import json
from pathlib import Path


CLUBS = ("kites", "ash", "pier", "ferry")
BOARDS = ("salt", "kiln")
SIDES = ("Defense", "Attack")
TAGS = ("sensor", "recon", "rifle")
LANES = "ABC"
OUTPUT = Path(__file__).resolve().parents[1] / "site" / "rounds.json"


def buy_and_log(group, session, number):
    observed = not (group % 5 == 2 and number in (3, 10))
    if group == 15 and session == 4:
        observed = number in (1, 2, 5, 7, 10)
    full_buy = number not in (1, 5, 9)
    if group % 5 == 3 and session >= 3:
        full_buy = number in (3, 4, 7, 8, 12)
    return full_buy, observed


def script(group, session, tag, number):
    """An exercise can repeat, change lanes, or have no clear pattern."""
    phase = (group * 7 + tag * 3) % 9
    first = (2 + group + tag) % 3
    position = (number * 5 + 3 * group + 2 * tag + session) % 12
    if phase == 2:
        return (first + number % 2) % 3
    if phase == 6:
        return (first + number) % 3
    quota = (8, 10, 9, 8)[session - 1]
    if session == 4:
        if phase in (1, 7):
            quota = 0
        elif phase == 3:
            quota = 5
        elif phase == 4:
            quota = 12
    if position < quota:
        return first
    if position == 11 and quota > 0:
        return (first + 2) % 3
    return (first + 1) % 3


def actions(group, session, number, full_buy):
    events = []
    for tag, name in enumerate(TAGS):
        if name == "rifle" and not full_buy:
            continue
        index = script(group, session, tag, number)
        lane = LANES[index]
        second = 4 + (session + number * 7 + group + tag * 3) % 22
        if name == "recon" and (session + number) % 6 == 0:
            second = 34
        events.append([name, lane, second])
        if name == "sensor" and number % 4 == 0:
            events.append([name, lane, second + 3])
        if name == "recon" and number % 5 == 0:
            events.append([name, LANES[(index + 1) % 3], 30])
    return sorted(events, key=lambda event: event[2])


def exercise(group, session):
    rounds = []
    for number in range(1, 13):
        full_buy, logged = buy_and_log(group, session, number)
        events = actions(group, session, number, full_buy) if logged else []
        rounds.append({"round": number, "logged": logged, "full": full_buy, "events": events})
    return rounds


def build():
    sessions = []
    for team_id, club in enumerate(CLUBS):
        for map_id, board in enumerate(BOARDS):
            for side_id, side in enumerate(SIDES):
                group = 4 * team_id + 2 * map_id + side_id
                for session in range(1, 5):
                    sessions.append({
                        "club": club, "map": board, "side": side, "session": session,
                        "rounds": exercise(group, session),
                    })
    return {"fictional": True, "schema": 1, "sessions": sessions}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check the committed log without writing")
    args = parser.parse_args()
    data = build()
    if args.check:
        if data != json.loads(OUTPUT.read_text(encoding="utf-8")):
            raise SystemExit("The practice logs differ. Regenerate them first.")
        print("Reproduced all 64 sessions and 768 rounds.")
    else:
        OUTPUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
