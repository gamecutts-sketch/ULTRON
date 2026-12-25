"""Talks to the Cloudflare Worker brain."""

from __future__ import annotations

import os

import requests


class BrainError(Exception):
    pass


class BrainClient:
    def __init__(self, cfg: dict):
        self.url = cfg["worker_url"].rstrip("/")
        token = os.environ.get(cfg.get("token_env", "ROBOT_TOKEN"), "")
        if not token:
            raise SystemExit(f"Set the {cfg.get('token_env', 'ROBOT_TOKEN')} environment variable to the Worker's ROBOT_TOKEN.")
        self.session = requests.Session()
        self.session.headers["authorization"] = f"Bearer {token}"
        self.timeout = cfg.get("timeout_seconds", 30)

    def think(self, kind: str, text: str, estop: bool, pose: dict) -> dict:
        try:
            r = self.session.post(
                f"{self.url}/think",
                json={"event": {"type": kind, "text": text}, "body": {"estop": estop, "pose": pose}},
                timeout=self.timeout,
            )
        except requests.RequestException as e:
            raise BrainError(f"can't reach the Worker: {e}") from e
        if r.status_code != 200:
            raise BrainError(f"Worker returned {r.status_code}: {r.text[:200]}")
        return r.json()
