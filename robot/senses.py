"""Ears (speech-to-text) and voice (text-to-speech).

Text mode uses the keyboard and prints replies. Voice mode uses:
  - SpeechRecognition + a microphone for ears (Google's free recognizer by default)
  - pyttsx3 for the voice (offline). Swap in a better TTS engine later if you like.
"""

from __future__ import annotations

import threading
from typing import Callable


class KeyboardEars:
    def __init__(self, on_heard: Callable[[str], None]):
        self.on_heard = on_heard
        self._thread = threading.Thread(target=self._loop, daemon=True)

    def start(self):
        self._thread.start()

    def stop(self):
        pass

    def _loop(self):
        while True:
            try:
                line = input("you> ").strip()
            except EOFError:
                return
            if line:
                self.on_heard(line)


class MicEars:
    def __init__(self, cfg: dict, on_heard: Callable[[str], None]):
        import speech_recognition as sr

        self.sr = sr
        self.on_heard = on_heard
        self.recognizer = sr.Recognizer()
        self.mic = sr.Microphone(device_index=cfg.get("device_index"))
        self.phrase_limit = cfg.get("phrase_time_limit", 8)
        self._stopper = None

    def start(self):
        with self.mic as source:
            self.recognizer.adjust_for_ambient_noise(source, duration=1)
        self._stopper = self.recognizer.listen_in_background(self.mic, self._callback, phrase_time_limit=self.phrase_limit)

    def stop(self):
        if self._stopper:
            self._stopper(wait_for_stop=False)

    def _callback(self, recognizer, audio):
        try:
            text = recognizer.recognize_google(audio)
        except (self.sr.UnknownValueError, self.sr.RequestError):
            return
        print(f"heard> {text}")
        self.on_heard(text)


class PrintVoice:
    def say(self, text: str):
        print(f"AI> {text}")

    def stop(self):
        pass


class TTSVoice:
    def __init__(self, cfg: dict):
        import pyttsx3

        self.engine = pyttsx3.init()
        self.engine.setProperty("rate", cfg.get("rate", 150))
        if cfg.get("voice_id"):
            self.engine.setProperty("voice", cfg["voice_id"])
        self.lock = threading.Lock()

    def say(self, text: str):
        print(f"AI> {text}")
        with self.lock:
            self.engine.say(text)
            self.engine.runAndWait()

    def stop(self):
        try:
            self.engine.stop()
        except Exception:
            pass


def make_ears(text_mode: bool, cfg: dict, on_heard):
    return KeyboardEars(on_heard) if text_mode else MicEars(cfg, on_heard)


def make_voice(text_mode: bool, cfg: dict):
    return PrintVoice() if text_mode else TTSVoice(cfg)
