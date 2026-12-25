"""The robot's main loop: listen, think (via the Cloudflare Worker), speak, move.

Run on the robot's computer (Raspberry Pi, Jetson, or a laptop for testing):

    python main.py --text            # type instead of talking, mock motors
    python main.py                   # microphone + speaker, driver from config.yaml

The "autonomy" comes from three things working together:
  1. it reacts to anything it hears,
  2. during quiet moments it gets an "idle" event and may decide to speak or move
     on its own,
  3. its mood and memories persist in the Worker between moments and restarts.
"""

from __future__ import annotations

import argparse
import queue
import random
import threading
import time
from pathlib import Path

import yaml

from brain_client import BrainClient, BrainError
from drivers import make_driver
from safety import SafetyGovernor
from senses import make_ears, make_voice


def load_config(path: Path) -> dict:
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


class Robot:
    def __init__(self, cfg: dict, text_mode: bool, driver_override: str | None):
        self.cfg = cfg
        self.brain = BrainClient(cfg["brain"])
        driver = make_driver(driver_override or ("mock" if text_mode else cfg["body"]["driver"]), cfg["body"])
        self.safety = SafetyGovernor(driver, cfg["body"], cfg["safety"])
        self.voice = make_voice(text_mode, cfg.get("voice", {}))
        self.events: queue.Queue[tuple[str, str]] = queue.Queue()
        self.ears = make_ears(text_mode, cfg.get("ears", {}), self.on_heard)
        self.stop_words = [w.lower() for w in cfg["safety"]["stop_words"]]
        self.resume_words = [w.lower() for w in cfg["safety"]["resume_words"]]
        self.last_activity = time.monotonic()
        self.running = True

    # --- input -----------------------------------------------------------
    def on_heard(self, text: str) -> None:
        """Called from the listening thread. Stop words are handled HERE, locally,
        before anything goes to the network, so they work even if the Worker is down."""
        lowered = text.lower()
        if any(w in lowered for w in self.stop_words):
            self.safety.estop("stop word heard")
            self.voice.stop()
            print("[SAFETY] Stop word heard. Motors disabled. Say a resume word to re-enable.")
            self.events.put(("system", "Your makers triggered the emergency stop."))
            return
        if self.safety.estopped and any(w in lowered for w in self.resume_words):
            if self.safety.release_estop():
                print("[SAFETY] Emergency stop released.")
                self.events.put(("system", "Your makers released the emergency stop."))
            return
        self.events.put(("heard", text))

    # --- loop ------------------------------------------------------------
    def run(self) -> None:
        self.safety.start()
        self.ears.start()
        print("Online. Ctrl+C to quit.")
        self.handle("system", "You have just been powered on.")
        idle_cfg = self.cfg["autonomy"]
        try:
            while self.running:
                try:
                    kind, text = self.events.get(timeout=0.5)
                    self.handle(kind, text)
                    continue
                except queue.Empty:
                    pass
                quiet_for = time.monotonic() - self.last_activity
                if quiet_for > idle_cfg["idle_after_seconds"] and random.random() < idle_cfg["idle_chance_per_check"]:
                    self.handle("idle", f"It has been quiet for {int(quiet_for)} seconds.")
        except KeyboardInterrupt:
            pass
        finally:
            print("Shutting down...")
            self.ears.stop()
            self.safety.shutdown()

    def handle(self, kind: str, text: str) -> None:
        self.last_activity = time.monotonic()
        try:
            reply = self.brain.think(kind, text, estop=self.safety.estopped, pose=self.safety.pose())
        except BrainError as e:
            print(f"[brain] {e}")
            return
        if self.cfg["debug"]["show_thoughts"] and reply.get("thought"):
            print(f"  (thinks: {reply['thought']})  [mood: {reply.get('mood')}]")
        say = reply.get("say", "")
        # Movement runs alongside speech; the governor checks every action.
        threading.Thread(target=self.safety.run_actions, args=(reply.get("actions", []),), daemon=True).start()
        if say:
            self.voice.say(say)
        self.last_activity = time.monotonic()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--config", default=str(Path(__file__).with_name("config.yaml")))
    p.add_argument("--text", action="store_true", help="keyboard in, text out, mock motors")
    p.add_argument("--driver", help="override body driver: mock | pca9685 | serial")
    args = p.parse_args()
    Robot(load_config(Path(args.config)), args.text, args.driver).run()


if __name__ == "__main__":
    main()
