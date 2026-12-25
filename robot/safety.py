"""The safety governor. EVERY movement goes through here; nothing else talks to motors.

What it enforces, no matter what the AI asks for:
  - only known action types and known joints
  - each joint stays inside its min/max angle from config.yaml
  - each joint moves no faster than its max_speed (deg/s), in small steps
  - a cap on actions per minute
  - emergency stop: from a stop word, an optional GPIO button, or code. While
    stopped, no motor moves. Releasing it needs a resume word AND the button up.
  - after a quiet period the body relaxes back to its neutral pose

This is the SOFTWARE layer. It does not replace the hardware kill switch that
cuts power to the motors. Wire that too (see README).
"""

from __future__ import annotations

import threading
import time
from collections import deque

GESTURES: dict[str, list[dict[str, float]]] = {
    # Each step: joint -> offset from neutral, in degrees.
    "nod": [{"head_tilt": -12}, {"head_tilt": 4}, {"head_tilt": 0}],
    "head_tilt": [{"head_pan": 8, "head_tilt": 10}, {}],
    "slow_shake": [{"head_pan": -15}, {"head_pan": 15}, {"head_pan": 0}],
    "open_hand": [{"right_shoulder": 25, "right_elbow": 30, "right_wrist": 20}],
    "point_forward": [{"right_shoulder": 60, "right_elbow": 0}],
    "rest": [{}],  # empty step = everything back to neutral
}


class SafetyGovernor:
    def __init__(self, driver, body_cfg: dict, safety_cfg: dict):
        self.driver = driver
        self.joints: dict[str, dict] = body_cfg["joints"]
        self.cfg = safety_cfg
        self.lock = threading.RLock()
        self._estop = threading.Event()
        self._estop_reason = ""
        self._recent_actions: deque[float] = deque()
        self._last_move = time.monotonic()
        self._pos = {name: float(j["neutral"]) for name, j in self.joints.items()}
        self._stop_threads = threading.Event()
        self._gpio = None

    # --- lifecycle -------------------------------------------------------
    def start(self):
        self.driver.enable()
        for name, angle in self._pos.items():
            self.driver.set_angle(self.joints[name]["channel"], angle)
        self._setup_gpio_estop()
        threading.Thread(target=self._relax_watchdog, daemon=True).start()

    def shutdown(self):
        self._stop_threads.set()
        try:
            if not self.estopped:
                self.move_to({n: j["neutral"] for n, j in self.joints.items()})
        finally:
            self.driver.disable()

    # --- emergency stop ----------------------------------------------------
    @property
    def estopped(self) -> bool:
        return self._estop.is_set()

    def estop(self, reason: str):
        self._estop_reason = reason
        self._estop.set()
        self.driver.disable()  # stop sending signals / release servos immediately

    def release_estop(self) -> bool:
        if self._gpio_pressed():
            print("[SAFETY] Can't release: the e-stop button is still pressed.")
            return False
        self._estop.clear()
        self.driver.enable()
        return True

    def _setup_gpio_estop(self):
        pin = self.cfg.get("estop_gpio_pin")
        if pin is None:
            return
        try:
            from gpiozero import Button  # Raspberry Pi only
        except ImportError:
            print("[SAFETY] gpiozero not installed; GPIO e-stop button disabled.")
            return
        self._gpio = Button(pin, pull_up=True)
        self._gpio.when_pressed = lambda: self.estop("e-stop button")
        if self._gpio.is_pressed:
            self.estop("e-stop button held at startup")

    def _gpio_pressed(self) -> bool:
        return bool(self._gpio and self._gpio.is_pressed)

    # --- actions -------------------------------------------------------------
    def pose(self) -> dict[str, float]:
        return {k: round(v, 1) for k, v in self._pos.items()}

    def _rate_ok(self) -> bool:
        now = time.monotonic()
        while self._recent_actions and now - self._recent_actions[0] > 60:
            self._recent_actions.popleft()
        if len(self._recent_actions) >= self.cfg["max_actions_per_minute"]:
            return False
        self._recent_actions.append(now)
        return True

    def run_actions(self, actions: list[dict]):
        for a in actions[:4]:
            if self.estopped:
                return
            if not isinstance(a, dict) or not self._rate_ok():
                continue
            try:
                self._run_one(a)
            except Exception as e:  # never let a bad action crash the robot
                print(f"[SAFETY] rejected action {a!r}: {e}")

    def _run_one(self, a: dict):
        t = a.get("type")
        if t == "look":
            self.move_to({
                "head_pan": self._neutral("head_pan") + float(a.get("pan", 0)),
                "head_tilt": self._neutral("head_tilt") + float(a.get("tilt", 0)),
            })
        elif t == "arm":
            name = f"{a.get('arm')}_{a.get('joint')}"
            if name not in self.joints:
                raise ValueError(f"unknown joint {name}")
            self.move_to({name: float(a["angle"])})
        elif t == "gesture":
            steps = GESTURES.get(a.get("gesture", ""))
            if steps is None:
                raise ValueError("unknown gesture")
            for step in steps:
                targets = {n: j["neutral"] for n, j in self.joints.items()} if not step else {
                    n: self._neutral(n) + off for n, off in step.items() if n in self.joints
                }
                self.move_to(targets)
        elif t == "eyes":
            if not self.estopped:
                self.driver.set_eyes(str(a.get("color", "#ff2020")), str(a.get("pattern", "steady")))
        elif t == "pause":
            time.sleep(min(5.0, max(0.0, float(a.get("seconds", 1)))))
        else:
            raise ValueError(f"unknown action type {t!r}")

    def _neutral(self, joint: str) -> float:
        return float(self.joints[joint]["neutral"]) if joint in self.joints else 0.0

    def move_to(self, targets: dict[str, float]):
        """Move joints to targets, clamped to limits, at no more than max_speed."""
        with self.lock:
            clamped = {}
            for name, angle in targets.items():
                j = self.joints.get(name)
                if j is None:
                    continue
                clamped[name] = min(j["max"], max(j["min"], float(angle)))
            if not clamped:
                return
            dt = self.cfg["step_seconds"]
            while True:
                if self.estopped:
                    return
                done = True
                for name, target in clamped.items():
                    cur = self._pos[name]
                    max_step = self.joints[name]["max_speed"] * dt
                    delta = max(-max_step, min(max_step, target - cur))
                    if abs(target - cur) > 0.01:
                        done = False
                        self._pos[name] = cur + delta
                        self.driver.set_angle(self.joints[name]["channel"], self._pos[name])
                if done:
                    break
                time.sleep(dt)
            self._last_move = time.monotonic()

    def _relax_watchdog(self):
        relax_after = self.cfg["relax_after_seconds"]
        while not self._stop_threads.wait(1.0):
            if self.estopped:
                continue
            if time.monotonic() - self._last_move > relax_after:
                if any(abs(self._pos[n] - j["neutral"]) > 0.5 for n, j in self.joints.items()):
                    self.move_to({n: j["neutral"] for n, j in self.joints.items()})
                self._last_move = time.monotonic()
