# ULTRON project: AXIOM, a robot AI

The brain for a home-built humanoid robot. The in-character AI is **AXIOM**, an original persona: a cold, theatrical machine that is sure it's the next step in evolution. Change its name and personality in [`worker/src/persona.ts`](worker/src/persona.ts).

```
 microphone ──► robot/ (Python, on the robot) ──HTTPS──► worker/ (Cloudflare Worker) ──► Claude
 speaker    ◄──   main loop, stop words        ◄──────   persona, memory (KV),
 motors     ◄──   SAFETY GOVERNOR ◄── actions             action allowlist
```

## How it "thinks on its own"

- **It reacts** to everything it hears.
- **It acts unprompted.** After a quiet spell, the robot sends an `idle` event. The AI decides whether to say something, look around or stay still.
- **It remembers.** Mood, recent moments and long-term facts (names, events) are stored in Cloudflare KV, so they survive restarts.
- **It gets things done.** It looks things up on the web, keeps a task list, speaks reminders and gives briefings.
- **It has an inner voice.** Each reply includes a short in-character remark (`thought` in the API), shown in the Mind panel and on the robot's console, never spoken. It is not the model's real reasoning: asking for that in a reply gets requests blocked.

Under the hood this is a language model (Claude) called in a loop with memory. It's convincing, but it isn't conscious.

## Safety: read this before powering motors

There are three layers, and you need all three:

1. **Hardware kill switch (you build this).** Put a big latching e-stop button in line with the **servo power supply**, not the computer's power. Pressing it must physically cut power to every motor. Keep it within reach whenever the body is powered.
2. **Safety governor** ([`robot/safety.py`](robot/safety.py)). Every movement passes through it. It enforces per-joint angle limits and speed limits, rejects unknown actions, caps actions per minute and relaxes to neutral when idle. Saying a stop word ("emergency stop", "freeze", "shut down now") disables the motors locally. This works even if the internet or the Worker is down. An optional Pi GPIO button does the same.
3. **Action allowlist** ([`worker/src/actions.ts`](worker/src/actions.ts)). The AI can only ask for `look`, `arm`, `eyes`, `gesture` and `pause`. It can't run code or control any device except this body. Beyond that it can only search the web, edit its own task list, write project files and open dashboard panels.

The Arduino bridge also has a dead-man timer: if commands stop for 2 seconds, the servos go limp.

Project code runs in a sealed-off frame (`worker/src/sandbox.ts`) that cannot see the dashboard, its token or the internet, apart from the jsDelivr library CDN. It cannot reach the robot either.

**Set your joint limits in [`robot/config.yaml`](robot/config.yaml) by measuring the real body.** Start with narrow ranges and slow speeds, then widen them gradually.

## 1. Deploy the brain (Cloudflare Worker)

Needs [Node.js](https://nodejs.org) 20+.

```powershell
cd worker
npm install
npx wrangler login
npx wrangler kv namespace create MEMORY      # paste the printed id into wrangler.toml
npx wrangler secret put ANTHROPIC_API_KEY    # from https://platform.claude.com
npx wrangler secret put ROBOT_TOKEN          # make up a long random password
npx wrangler deploy
```

`wrangler deploy` prints your Worker URL. If you already created a Worker in the dashboard, set `name` in `wrangler.toml` to its name so the deploy replaces it.

**Model:** it uses `claude-opus-5-6` at `low` effort by default. To change it, edit `MODEL` and `EFFORT` in `wrangler.toml`. `claude-haiku-5-5` is much cheaper and faster but less in character. Claude Opus 5.6 requires your Anthropic org to allow 30-day data retention. **Refusal fallback** is on: if a request gets declined, the API retries it on a fallback model automatically.

## 2. Run the robot

Needs [Python](https://www.python.org) 3.10+.

```powershell
cd robot
pip install -r requirements.txt
$env:ROBOT_TOKEN = "the same token you gave the Worker"
python test_safety.py          # checks the governor, no hardware needed
python main.py --text          # type to it; motors are simulated
python main.py                 # microphone + speaker + the driver set in config.yaml
```

Put your Worker URL in `robot/config.yaml` under `brain.worker_url`.

### Hooking up the body

Set `body.driver` in `config.yaml`:

| Driver | Hardware |
|---|---|
| `mock` | No hardware; prints the moves |
| `pca9685` | Raspberry Pi + PCA9685 servo board. Uncomment `adafruit-circuitpython-servokit` in requirements.txt |
| `serial` | Arduino over USB. Flash [`robot/arduino/servo_bridge.ino`](robot/arduino/servo_bridge.ino) and uncomment `pyserial` |

Map each joint to its servo channel and limits under `body.joints`. To add joints or gestures, edit `config.yaml`, `GESTURES` in `safety.py`, and the action list in `worker/src/actions.ts`.

## Worker API

Open the Worker's address in a browser for the dashboard (it asks for the `ROBOT_TOKEN`). The grey control deck has a side menu that opens each panel, and editable shortcuts stored in your browser. Its body view is a simulation: the joint limits and speeds in `worker/src/page.ts` are copied from `robot/config.yaml`, so update both. The weather panel sends the city you search for from your browser to [Open-Meteo](https://open-meteo.com) (free for non-commercial use), and a one-line summary goes to Claude with each message. "Hold still" there only stops the simulation, not a real robot. "Autonomy" sends a paid Claude request after each quiet minute, so it is off by default.

**Install it as an app:** open the dashboard in Chrome or Edge and press "Install AXIOM as an app", or use the install icon in the address bar. It still needs the internet, and updates itself on each deploy.

**What it can do from the dashboard**

- **Web search:** it searches when an answer needs current facts, and lists its sources in the chat. A searched question makes at least three Claude requests plus a fee per search (about $0.01 each).
- **Tasks and reminders:** ask for them or add them yourself. Reminders are spoken only while the dashboard is open and unlocked, and cost nothing.
- **Hands-free:** say "Axiom" and then your request. While it is on, your browser's speech service receives everything the microphone hears; only requests that start with its name (or follow it within 8 seconds) go to Claude. "Axiom, freeze" stops the simulated body without a Claude request.
- **Projects:** saved workspaces for documents, code, simulations and 3D models. Files save themselves a few seconds after you stop typing. Python (with numpy and matplotlib), JavaScript and web pages run in the browser; STL, STEP, IGES, OBJ, 3MF, PLY and GLB models open in a viewer. AXIOM can start projects and write files, and can read and rewrite the text file you have open; the version before its last change is kept. While a project is open, each message to AXIOM includes the open file (up to 40,000 characters), so long files cost more. If two people edit the same file at once, the last save wins.
- **Briefing:** the day, the weather, what is due and what to do first.

All routes except `/`, `/health`, the app manifest, its icons and `/sandbox` (an empty runner page) need `Authorization: Bearer <ROBOT_TOKEN>`.

- `POST /think` with `{"event": {"type": "heard"|"saw"|"idle"|"system", "text": "..."}, "body": {"estop": false}}` returns `{thought, say, mood, actions, tasks, sources, ...}`
- `GET /memory` shows what it remembers. `DELETE /memory` wipes it. `POST /memory/forget` with `{"fact": "..."}` removes one fact.
- `/projects` and `/projects/<id>/files` list, create, read, change and delete projects and files (see `worker/src/projects.ts`). Files can be up to 20 MB and are kept in the same KV namespace; `DELETE /memory` does not touch them. Cloudflare's free plan allows 1,000 KV writes a day and 1 GB in total.
- `POST /tasks` with `{"op": "add", "text": "...", "due": "ISO time, optional"}`, or `{"op": "done"|"undo"|"remove", "id": "..."}`
