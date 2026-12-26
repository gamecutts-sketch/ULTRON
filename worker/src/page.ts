// The browser chat page, served at "/". It holds no secrets: the visitor types
// the ROBOT_TOKEN, which is kept in that browser tab only and sent to /think.
// Everything the AI says is inserted with textContent, never as HTML.

export const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AXIOM</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #14191a; --panel: #1c2324; --line: #344041; --text: #e4e8e3;
    --muted: #9aa8a5; --accent: #63b8a2; --copper: #d9935f;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body {
    margin: 0; height: 100dvh; display: flex; flex-direction: column;
    background: var(--bg); color: var(--text);
    font: 16px/1.5 system-ui, "Segoe UI", sans-serif;
  }
  header {
    display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px;
    padding: 12px 20px; border-bottom: 1px solid var(--line);
  }
  h1 { margin: 0; font-size: 20px; font-weight: 600; }
  #mood { color: var(--copper); }
  .controls { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 14px; }
  label.check { display: flex; align-items: center; gap: 6px; cursor: pointer; }
  input[type=checkbox] { accent-color: var(--accent); width: 16px; height: 16px; }
  button, input[type=text], input[type=password] {
    font: inherit; color: inherit; background: var(--panel);
    border: 1px solid var(--line); border-radius: 6px; padding: 8px 14px;
  }
  button { cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: .5; cursor: default; }
  button.primary { background: var(--accent); border-color: var(--accent); color: #0d1716; font-weight: 600; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  main { flex: 1; overflow-y: auto; }
  #log, #login, #composer { width: 100%; max-width: 760px; margin: 0 auto; padding: 20px; }
  #login { padding-top: 12vh; }
  #login p { color: var(--muted); }
  .row { display: flex; gap: 8px; }
  .row input { flex: 1; min-width: 0; }
  .you, .ai, .note { margin: 0 0 20px; overflow-wrap: anywhere; }
  .you { margin-left: auto; width: fit-content; max-width: 80%; background: var(--panel); padding: 8px 14px; border-radius: 6px; }
  .ai .say { font-size: 19px; white-space: pre-wrap; }
  .ai .silent { color: var(--muted); }
  .thought { color: var(--muted); font-size: 14px; margin-top: 6px; }
  .moves { color: var(--copper); font: 13px/1.5 ui-monospace, Consolas, monospace; margin-top: 4px; }
  .note { color: var(--muted); font-size: 14px; }
  .error { color: #f0a08a; }
  body.hide-thoughts .thought { display: none; }
  footer { border-top: 1px solid var(--line); }
  #composer { padding-top: 14px; padding-bottom: 14px; }
</style>
</head>
<body>
<header>
  <h1>AXIOM</h1>
  <span id="mood" role="status"></span>
  <div class="controls" id="controls" hidden>
    <label class="check"><input type="checkbox" id="thoughts" checked> Show thoughts</label>
    <label class="check"><input type="checkbox" id="speak"> Speak aloud</label>
    <label class="check" title="Every quiet moment is a paid Claude request"><input type="checkbox" id="idle"> Act on its own</label>
    <button id="memories">Memories</button>
    <button id="lock">Lock</button>
  </div>
</header>
<main id="scroll">
  <form id="login">
    <p>Enter your ROBOT_TOKEN to wake it up. The token stays in this tab and is forgotten when you close it.</p>
    <div class="row">
      <input type="password" id="token" aria-label="ROBOT_TOKEN" autocomplete="off" required>
      <button class="primary" id="unlock">Unlock</button>
    </div>
    <p class="error" id="loginError" role="alert"></p>
  </form>
  <div id="log" aria-live="polite" hidden></div>
</main>
<footer id="footer" hidden>
  <form id="composer" class="row">
    <input type="text" id="message" aria-label="Message" placeholder="Say something" maxlength="2000" autocomplete="off">
    <button class="primary" id="send">Send</button>
  </form>
</footer>
<script>
(function () {
  "use strict";
  var KEY = "robot_token";
  var IDLE_MS = 60000;
  var $ = function (id) { return document.getElementById(id); };
  var token = sessionStorage.getItem(KEY) || "";
  var busy = false;
  var session = 0; // goes up on lock, so late replies are dropped
  var idleTimer = 0;

  function el(cls, text, parent) {
    var d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    (parent || $("log")).appendChild(d);
    return d;
  }
  function toEnd() { $("scroll").scrollTop = $("scroll").scrollHeight; }

  async function api(path, options) {
    var o = options || {};
    var res = await fetch(path, {
      method: o.method || "GET",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: o.body ? JSON.stringify(o.body) : undefined
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var err = new Error(data.error || "The Worker returned error " + res.status);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function describe(a) {
    var parts = [a.type];
    Object.keys(a).forEach(function (k) { if (k !== "type") parts.push(k + "=" + a[k]); });
    return parts.join(" ");
  }

  function showReply(r, kind) {
    $("mood").textContent = r.mood || "";
    var moves = r.actions || [];
    if (kind === "idle" && !r.say && !moves.length) return;
    var box = el("ai", "");
    if (r.say) el("say", r.say, box); else el("silent", "(stays silent)", box);
    if (r.thought) el("thought", "Thinks: " + r.thought, box);
    if (moves.length) el("moves", moves.map(describe).join(" | "), box);
    if (r.say && $("speak").checked && window.speechSynthesis) {
      var u = new SpeechSynthesisUtterance(r.say);
      u.rate = 0.85; u.pitch = 0.6;
      speechSynthesis.speak(u);
    }
  }

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if ($("idle").checked && token) {
      idleTimer = setTimeout(function () {
        if (document.hidden || busy) scheduleIdle();
        else think("idle", "It has been quiet for a minute.");
      }, IDLE_MS);
    }
  }

  async function think(kind, text) {
    if (busy) return;
    busy = true;
    var mine = session;
    clearTimeout(idleTimer);
    $("send").disabled = true;
    var wait = kind === "heard" ? el("note", "Thinking...") : null;
    toEnd();
    try {
      var r = await api("/think", { method: "POST", body: { event: { type: kind, text: text } } });
      if (mine === session) showReply(r, kind);
    } catch (e) {
      if (mine === session) {
        if (e.status === 401) lock("That token no longer works.");
        else el("note error", "No reply: " + e.message);
      }
    }
    if (wait) wait.remove();
    busy = false;
    $("send").disabled = false;
    toEnd();
    scheduleIdle();
  }

  function open(memory) {
    sessionStorage.setItem(KEY, token);
    $("login").hidden = true;
    ["log", "footer", "controls"].forEach(function (id) { $(id).hidden = false; });
    $("mood").textContent = memory.mood || "";
    $("message").focus();
  }

  function lock(message) {
    session++;
    token = "";
    sessionStorage.removeItem(KEY);
    clearTimeout(idleTimer);
    if (window.speechSynthesis) speechSynthesis.cancel();
    $("idle").checked = false;
    $("log").textContent = "";
    $("mood").textContent = "";
    ["log", "footer", "controls"].forEach(function (id) { $(id).hidden = true; });
    $("login").hidden = false;
    $("loginError").textContent = message || "";
    $("token").value = "";
    $("token").focus();
  }

  async function unlock() {
    $("unlock").disabled = true;
    $("loginError").textContent = "";
    try {
      open(await api("/memory"));
    } catch (e) {
      lock(e.status === 401
        ? "That token doesn't match the ROBOT_TOKEN secret on the Worker."
        : "Couldn't connect: " + e.message);
    }
    $("unlock").disabled = false;
  }

  $("login").addEventListener("submit", function (e) {
    e.preventDefault();
    token = $("token").value.trim();
    if (token) unlock();
  });
  $("composer").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = $("message").value.trim();
    if (!text || busy) return;
    $("message").value = "";
    el("you", text);
    think("heard", text);
  });
  $("lock").addEventListener("click", function () { lock(""); });
  $("idle").addEventListener("change", scheduleIdle);
  $("thoughts").addEventListener("change", function () {
    document.body.classList.toggle("hide-thoughts", !this.checked);
  });
  $("speak").addEventListener("change", function () {
    if (!this.checked && window.speechSynthesis) speechSynthesis.cancel();
  });
  $("memories").addEventListener("click", async function () {
    var mine = session;
    try {
      var m = await api("/memory");
      if (mine !== session) return;
      var facts = m.facts || [];
      var box = el("note", facts.length ? "It remembers:" : "It has no long-term memories yet.");
      facts.forEach(function (f) { el("", "- " + f, box); });
      if (facts.length || (m.recent || []).length) {
        var b = document.createElement("button");
        b.textContent = "Erase all memories";
        b.addEventListener("click", async function () {
          if (!confirm("Erase everything it remembers? This can't be undone.")) return;
          try {
            await api("/memory", { method: "DELETE" });
            box.textContent = "All memories erased.";
          } catch (e) { el("note error", "Couldn't erase: " + e.message); }
        });
        box.appendChild(b);
      }
    } catch (e) {
      if (mine === session) el("note error", "Couldn't load memories: " + e.message);
    }
    toEnd();
  });

  if (token) unlock(); else $("token").focus();
})();
</script>
</body>
</html>`;
