"""Motor/LED drivers. Only safety.py calls these.

  mock     - prints what would happen (default for testing)
  pca9685  - Raspberry Pi + PCA9685 16-channel servo board (adafruit-circuitpython-servokit)
  serial   - an Arduino running arduino/servo_bridge.ino over USB
"""

from __future__ import annotations

import threading
import time


class MockDriver:
    def __init__(self, cfg: dict):
        self.quiet = cfg.get("mock_quiet", False)
        self._last: dict[int, int] = {}

    def enable(self):
        print("[body] motors enabled")

    def disable(self):
        print("[body] motors disabled")

    def set_angle(self, channel: int, angle: float):
        a = int(round(angle))
        if self._last.get(channel) != a:  # only print when the whole degree changes
            self._last[channel] = a
            if not self.quiet:
                print(f"[body] ch{channel} -> {a} deg")

    def set_eyes(self, color: str, pattern: str):
        print(f"[body] eyes {color} {pattern}")


class PCA9685Driver:
    def __init__(self, cfg: dict):
        from adafruit_servokit import ServoKit

        self.kit = ServoKit(channels=16)
        self.enabled = False

    def enable(self):
        self.enabled = True

    def disable(self):
        self.enabled = False
        for ch in range(16):
            try:
                self.kit.servo[ch].angle = None  # stop pulses: servo goes limp
            except Exception:
                pass

    def set_angle(self, channel: int, angle: float):
        if self.enabled:
            self.kit.servo[channel].angle = max(0.0, min(180.0, angle))

    def set_eyes(self, color: str, pattern: str):
        pass  # wire eye LEDs to your own pins/strip and fill this in


class SerialDriver:
    def __init__(self, cfg: dict):
        import serial

        self.port = serial.Serial(cfg.get("serial_port", "/dev/ttyUSB0"), cfg.get("serial_baud", 115200), timeout=1)
        self.enabled = False
        self._write_lock = threading.Lock()
        # The Arduino goes limp after 2 s of silence, so keep talking to it even
        # when nothing is moving. If this program dies, the heartbeat dies too.
        threading.Thread(target=self._heartbeat, daemon=True).start()

    def _heartbeat(self):
        while True:
            time.sleep(0.5)
            if self.enabled:
                self._send("H")

    def _send(self, line: str):
        with self._write_lock:
            self.port.write((line + "\n").encode())

    def enable(self):
        self.enabled = True
        self._send("ON")

    def disable(self):
        self.enabled = False
        self._send("OFF")

    def set_angle(self, channel: int, angle: float):
        if self.enabled:
            self._send(f"S {channel} {int(round(max(0, min(180, angle))))}")

    def set_eyes(self, color: str, pattern: str):
        self._send(f"E {color.lstrip('#')} {pattern}")


def make_driver(name: str, cfg: dict):
    return {"mock": MockDriver, "pca9685": PCA9685Driver, "serial": SerialDriver}[name](cfg)
