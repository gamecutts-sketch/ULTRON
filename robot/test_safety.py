"""Checks the safety governor without any hardware or network.

    python test_safety.py
"""

from pathlib import Path

import yaml

from safety import SafetyGovernor


class RecordingDriver:
    def __init__(self):
        self.enabled = False
        self.moves: list[tuple[int, float]] = []

    def enable(self):
        self.enabled = True

    def disable(self):
        self.enabled = False

    def set_angle(self, ch, angle):
        assert self.enabled, "moved a motor while disabled!"
        self.moves.append((ch, angle))

    def set_eyes(self, color, pattern):
        pass


def make():
    cfg = yaml.safe_load(Path(__file__).with_name("config.yaml").read_text())
    cfg["safety"]["estop_gpio_pin"] = None
    cfg["safety"]["step_seconds"] = 0.001
    d = RecordingDriver()
    g = SafetyGovernor(d, cfg["body"], cfg["safety"])
    g.start()
    return g, d, cfg


def test_clamps_to_limits():
    g, d, cfg = make()
    g.run_actions([{"type": "look", "pan": 500, "tilt": -500}])
    j = cfg["body"]["joints"]
    assert g.pose()["head_pan"] == j["head_pan"]["max"]
    assert g.pose()["head_tilt"] == j["head_tilt"]["min"]


def test_speed_limit():
    g, d, cfg = make()
    d.moves.clear()
    g.run_actions([{"type": "arm", "arm": "right", "joint": "shoulder", "angle": 120}])
    step = cfg["body"]["joints"]["right_shoulder"]["max_speed"] * cfg["safety"]["step_seconds"]
    angles = [a for ch, a in d.moves if ch == cfg["body"]["joints"]["right_shoulder"]["channel"]]
    assert all(abs(b - a) <= step + 1e-9 for a, b in zip(angles, angles[1:])), "moved faster than max_speed"


def test_rejects_unknown():
    g, d, _ = make()
    d.moves.clear()
    g.run_actions([{"type": "self_destruct"}, {"type": "arm", "arm": "tail", "joint": "x", "angle": 10}, "junk"])
    assert d.moves == []


def test_estop_blocks_motion():
    g, d, _ = make()
    g.estop("test")
    d.moves.clear()
    g.run_actions([{"type": "look", "pan": 30}])  # driver asserts if it gets called while disabled
    assert d.moves == []
    assert g.release_estop()
    g.run_actions([{"type": "look", "pan": 30}])
    assert d.moves


def test_rate_limit():
    g, d, cfg = make()
    limit = cfg["safety"]["max_actions_per_minute"]
    for _ in range(limit + 10):
        g.run_actions([{"type": "pause", "seconds": 0}])
    assert len(g._recent_actions) == limit


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print(f"PASS {name}")
    print("All safety checks passed.")
