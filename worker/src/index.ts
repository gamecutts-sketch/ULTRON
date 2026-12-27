import Anthropic from "@anthropic-ai/sdk";
import { PERSONA, AI_NAME } from "./persona";
import { REPLY_SCHEMA, sanitizeActions, MOODS, type Action } from "./actions";
import { PAGE } from "./page";

export interface Env {
  ANTHROPIC_API_KEY: string; // secret: wrangler secret put ANTHROPIC_API_KEY
  ROBOT_TOKEN: string; // secret: wrangler secret put ROBOT_TOKEN (shared with the robot)
  MEMORY: KVNamespace;
  MODEL?: string; // default claude-opus-5-6
  EFFORT?: string; // low | medium | high (low keeps replies fast)
}

type EventType = "heard" | "saw" | "idle" | "system";
interface ThinkRequest {
  event: { type: EventType; text?: string };
  body?: { estop?: boolean; pose?: Record<string, number>; weather?: string };
}

interface Memory {
  mood: string;
  facts: string[]; // long-term
  recent: { t: string; event: string; said: string; kind?: EventType; text?: string; mood?: string }[]; // short-term
}

const MAX_FACTS = 60;
const MAX_RECENT = 16;
const MEMORY_KEY = "memory:v1";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

async function loadMemory(env: Env): Promise<Memory> {
  const m = await env.MEMORY.get<Memory>(MEMORY_KEY, "json");
  return m ?? { mood: "calm", facts: [], recent: [] };
}

function describeEvent(e: ThinkRequest["event"]): string {
  const text = (e.text ?? "").slice(0, 2000);
  switch (e.type) {
    case "heard":
      return `Someone said to you: "${text}"`;
    case "saw":
      return `You see: ${text}`;
    case "idle":
      return `A quiet moment passes.${text ? ` (${text})` : ""} You may stay silent.`;
    case "system":
      return `[System note from your makers' software: ${text}]`;
  }
}

async function think(req: ThinkRequest, env: Env) {
  const memory = await loadMemory(env);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  const context = [
    `Current time: ${new Date().toISOString()}`,
    `Your current mood: ${memory.mood}`,
    req.body?.estop ? "EMERGENCY STOP IS ACTIVE. Your motors are disabled." : "",
    typeof req.body?.weather === "string" && req.body.weather
      ? `Weather where your makers are (background only, mention it rarely): ${req.body.weather.slice(0, 200)}`
      : "",
    memory.facts.length ? `Things you remember:\n- ${memory.facts.join("\n- ")}` : "You remember nothing in particular yet.",
    memory.recent.length
      ? `Recent moments (oldest first):\n${memory.recent.map((r) => `- ${r.event} -> you said: "${r.said}"`).join("\n")}`
      : "",
    `Now: ${describeEvent(req.event)}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await client.beta.messages.create({
    model: env.MODEL || "claude-opus-5-6",
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: {
      effort: (env.EFFORT as "low" | "medium" | "high") || "low",
      format: { type: "json_schema", schema: REPLY_SCHEMA },
    },
    system: [{ type: "text", text: PERSONA, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: context }],
  } as any);

  // For the dashboard's token and cost readout.
  const meta = { model: response.model, usage: response.usage };

  if (response.stop_reason !== "end_turn") {
    // refusal, schema_enforcement_failed, max_tokens... stay quiet and still.
    return { name: AI_NAME, thought: `(no reply: ${response.stop_reason})`, say: "", mood: memory.mood, actions: [] as Action[], remembered: [] as string[], ...meta };
  }

  const text = response.content.find((b: any) => b.type === "text") as { text: string } | undefined;
  let parsed: any;
  try {
    parsed = JSON.parse(text?.text ?? "{}");
  } catch {
    return { name: AI_NAME, thought: "(unparseable reply)", say: "", mood: memory.mood, actions: [] as Action[], remembered: [] as string[], ...meta };
  }

  const say = typeof parsed.say === "string" ? parsed.say.slice(0, 600) : "";
  const mood = MOODS.includes(parsed.mood) ? parsed.mood : memory.mood;
  // E-stop: the body must not move, whatever the model asked for.
  const actions = req.body?.estop ? [] : sanitizeActions(parsed.actions);
  const remember: string[] = Array.isArray(parsed.remember)
    ? parsed.remember.filter((f: unknown) => typeof f === "string").map((f: string) => f.slice(0, 200)).slice(0, 3)
    : [];

  // Save memory.
  memory.mood = mood;
  memory.facts = [...memory.facts, ...remember].slice(-MAX_FACTS);
  if (req.event.type !== "idle" || say) {
    memory.recent = [...memory.recent, {
      t: new Date().toISOString(),
      event: describeEvent(req.event),
      said: say,
      kind: req.event.type,
      text: (req.event.text ?? "").slice(0, 2000),
      mood,
    }].slice(-MAX_RECENT);
  }
  await env.MEMORY.put(MEMORY_KEY, JSON.stringify(memory));

  return { name: AI_NAME, thought: String(parsed.thought ?? ""), say, mood, actions, remembered: remember, ...meta };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") return json({ ok: true, name: AI_NAME });
    if (url.pathname === "/" && request.method === "GET") {
      return new Response(PAGE, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "content-security-policy":
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
          "referrer-policy": "no-referrer",
        },
      });
    }

    // Everything below needs the robot's token.
    const auth = request.headers.get("authorization") ?? "";
    if (!env.ROBOT_TOKEN || auth !== `Bearer ${env.ROBOT_TOKEN}`) return json({ error: "unauthorized" }, 401);

    try {
      if (url.pathname === "/think" && request.method === "POST") {
        const body = (await request.json()) as ThinkRequest;
        if (!body?.event || !["heard", "saw", "idle", "system"].includes(body.event.type)) {
          return json({ error: "bad event" }, 400);
        }
        return json(await think(body, env));
      }
      if (url.pathname === "/memory" && request.method === "GET") return json(await loadMemory(env));
      if (url.pathname === "/memory" && request.method === "DELETE") {
        await env.MEMORY.delete(MEMORY_KEY);
        return json({ ok: true });
      }
      if (url.pathname === "/memory/forget" && request.method === "POST") {
        const { fact } = (await request.json()) as { fact?: string };
        const memory = await loadMemory(env);
        memory.facts = memory.facts.filter((f) => f !== fact);
        await env.MEMORY.put(MEMORY_KEY, JSON.stringify(memory));
        return json(memory);
      }
      return json({ error: "not found" }, 404);
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) return json({ error: "rate limited" }, 429);
      if (err instanceof Anthropic.AuthenticationError) return json({ error: "bad Anthropic API key" }, 500);
      if (err instanceof Anthropic.APIError) return json({ error: `Claude API error ${err.status}` }, 502);
      return json({ error: String(err) }, 500);
    }
  },
};
