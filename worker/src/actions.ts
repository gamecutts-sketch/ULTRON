// The ONLY things the AI may ask the body to do.
// The Worker filters the model's output against this list, and the robot's
// safety governor checks every request again (with real limits) before any
// motor moves. Two layers, on purpose.

export const ACTION_TYPES = ["look", "arm", "eyes", "gesture", "pause"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export const GESTURES = ["nod", "head_tilt", "slow_shake", "open_hand", "point_forward", "rest"] as const;
export const EYE_PATTERNS = ["steady", "pulse", "flicker", "off"] as const;
// Dashboard panels it may open.
export const PANELS = ["home", "chat", "tasks", "projects", "body", "mind", "memory", "weather", "session"] as const;
export const MOODS = ["amused", "contemptuous", "curious", "brooding", "irritated", "intrigued", "calm"] as const;

export interface Action {
  type: ActionType;
  pan?: number; // look: degrees, -90 (left) .. 90 (right)
  tilt?: number; // look: degrees, -45 (down) .. 45 (up)
  arm?: "left" | "right";
  joint?: "shoulder" | "elbow" | "wrist";
  angle?: number; // arm: degrees, 0..180
  color?: string; // eyes: "#rrggbb"
  pattern?: (typeof EYE_PATTERNS)[number];
  gesture?: (typeof GESTURES)[number];
  seconds?: number; // pause: 0..5
}

// JSON schema for the model's reply (structured outputs).
export const REPLY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["aside", "say", "mood", "actions", "remember", "search", "commands"],
  properties: {
    // A remark, not reasoning: requests that ask for the model's reasoning in
    // the reply get blocked (stop_details.category "reasoning_extraction").
    aside: { type: "string" },
    say: { type: "string" },
    mood: { type: "string", enum: [...MOODS] },
    actions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type"],
        properties: {
          type: { type: "string", enum: [...ACTION_TYPES] },
          pan: { type: "number" },
          tilt: { type: "number" },
          arm: { type: "string", enum: ["left", "right"] },
          joint: { type: "string", enum: ["shoulder", "elbow", "wrist"] },
          angle: { type: "number" },
          color: { type: "string" },
          pattern: { type: "string", enum: [...EYE_PATTERNS] },
          gesture: { type: "string", enum: [...GESTURES] },
          seconds: { type: "number" },
        },
      },
    },
    remember: { type: "array", items: { type: "string" } },
    search: { type: "string" },
    commands: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type"],
        properties: {
          type: { type: "string", enum: ["add_task", "complete_task", "remove_task", "show_panel", "create_project", "open_project", "write_file"] },
          name: { type: "string" },
          text: { type: "string" },
          due: { type: "string" },
          id: { type: "string" },
          panel: { type: "string", enum: [...PANELS] },
        },
      },
    },
  },
} as const;

const clamp = (v: unknown, lo: number, hi: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined;

/** Drop anything not on the list and clamp numbers to sane ranges. */
export function sanitizeActions(raw: unknown): Action[] {
  if (!Array.isArray(raw)) return [];
  const out: Action[] = [];
  for (const a of raw.slice(0, 4)) {
    if (!a || typeof a !== "object") continue;
    const t = (a as Action).type;
    if (!ACTION_TYPES.includes(t)) continue;
    const src = a as Action;
    switch (t) {
      case "look":
        out.push({ type: t, pan: clamp(src.pan, -90, 90) ?? 0, tilt: clamp(src.tilt, -45, 45) ?? 0 });
        break;
      case "arm":
        if ((src.arm === "left" || src.arm === "right") && ["shoulder", "elbow", "wrist"].includes(src.joint ?? "")) {
          const angle = clamp(src.angle, 0, 180);
          if (angle !== undefined) out.push({ type: t, arm: src.arm, joint: src.joint, angle });
        }
        break;
      case "eyes": {
        const color = typeof src.color === "string" && /^#[0-9a-fA-F]{6}$/.test(src.color) ? src.color : "#ff2020";
        const pattern = EYE_PATTERNS.includes(src.pattern as never) ? src.pattern : "steady";
        out.push({ type: t, color, pattern });
        break;
      }
      case "gesture":
        if (GESTURES.includes(src.gesture as never)) out.push({ type: t, gesture: src.gesture });
        break;
      case "pause":
        out.push({ type: t, seconds: clamp(src.seconds, 0, 5) ?? 1 });
        break;
    }
  }
  return out;
}
