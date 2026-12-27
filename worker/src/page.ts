// The browser dashboard, served at "/". It holds no secrets: the visitor types
// the ROBOT_TOKEN, which is kept in that browser tab only and sent to the API.
// Everything the AI says is inserted with textContent, never as HTML.
//
// The body view is a SIMULATION. JOINTS and GESTURES below mirror
// robot/config.yaml and robot/safety.py; change them together.
//
// This whole file is one template literal: no backticks, backslashes or
// dollar-brace inside it.

export const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AXIOM</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #111819; --raise: #1a2425; --line: #2e3d3e; --text: #e6e9e2;
    --muted: #9dacaa; --copper: #dd9a63; --mood: #b9c9c3; --alarm: #f0957c;
    --display: Bahnschrift, "DIN Alternate", "Avenir Next Condensed", "Roboto Condensed", system-ui, sans-serif;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body {
    margin: 0; height: 100dvh; display: grid; grid-template-rows: auto minmax(0, 1fr);
    background: var(--bg); color: var(--text); font: 15px/1.5 system-ui, "Segoe UI", sans-serif;
  }
  button, input {
    font: inherit; color: inherit; background: var(--raise);
    border: 1px solid var(--line); border-radius: 4px; padding: 7px 13px;
  }
  button { cursor: pointer; white-space: nowrap; }
  button:hover:not(:disabled) { border-color: var(--mood); }
  button:disabled { opacity: .5; cursor: default; }
  button[aria-pressed=true] { background: var(--mood); border-color: var(--mood); color: #101616; }
  button.primary { background: var(--copper); border-color: var(--copper); color: #1b1109; font-weight: 600; }
  :focus-visible { outline: 2px solid var(--copper); outline-offset: 2px; }
  h1, h2 { font-family: var(--display); font-weight: 600; margin: 0; }
  h1 { font-size: 24px; }
  h2 { font-size: 17px; }
  .sub { color: var(--muted); font-size: 13px; }

  header {
    display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px;
    padding: 10px 20px; border-bottom: 1px solid var(--line);
  }
  #state { font-family: var(--display); font-size: 17px; color: var(--mood); }
  .controls { margin-left: auto; display: flex; flex-wrap: wrap; gap: 8px; }

  .deck { display: grid; grid-template-columns: 300px minmax(0, 1fr) 330px; min-height: 0; }
  .side { overflow-y: auto; padding: 18px 20px; }
  #body { border-right: 1px solid var(--line); }
  #mind { border-left: 1px solid var(--line); }
  .side section + section { margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--line); }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }

  /* body */
  #rig { display: block; width: 100%; height: auto; margin: 4px 0; }
  #rig .frame { fill: none; stroke: var(--muted); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  #rig .limb { fill: none; stroke: var(--copper); stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
  #rig .pivot { fill: var(--bg); stroke: var(--copper); stroke-width: 2; }
  #rig .plate { fill: var(--raise); stroke: var(--muted); stroke-width: 2; }
  #eye.pulse { animation: pulse 1.8s ease-in-out infinite; }
  #eye.flicker { animation: pulse .7s steps(3) infinite; }
  #eye.off { fill: #344 !important; }
  @keyframes pulse { 50% { opacity: .35; } }
  .joint { display: grid; grid-template-columns: 104px 1fr 38px; align-items: center; gap: 8px; font-size: 13px; height: 23px; }
  .joint span { color: var(--muted); }
  .joint b { font-weight: 500; text-align: right; font-variant-numeric: tabular-nums; }
  .track { height: 2px; background: var(--line); position: relative; }
  .track i { position: absolute; top: -4px; width: 3px; height: 10px; margin-left: -1px; background: var(--text); }
  .joint.limit i { background: var(--alarm); }
  .joint.limit b { color: var(--alarm); }
  #hold { width: 100%; margin-top: 12px; }
  #hold[aria-pressed=true] { background: var(--alarm); border-color: var(--alarm); }

  /* centre */
  #talk { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; min-height: 0; }
  .core { display: grid; place-items: center; padding: 8px 0 0; }
  #core { width: min(270px, 32vh); aspect-ratio: 1; display: block; }
  #log { overflow-y: auto; padding: 12px 24px; }
  #log > div { max-width: 700px; margin: 0 auto 18px; overflow-wrap: anywhere; }
  .you p { margin: 0 0 0 auto; width: fit-content; max-width: 82%; background: var(--raise); padding: 7px 13px; border-radius: 4px; }
  .ai { font-size: 19px; line-height: 1.45; white-space: pre-wrap; }
  .past { opacity: .72; }
  .silent, .note { color: var(--muted); font-size: 14px; }
  .error { color: var(--alarm); font-size: 14px; }
  form.row { display: flex; gap: 8px; width: 100%; max-width: 748px; margin: 0 auto; padding: 12px 24px 16px; }
  .row input { flex: 1; min-width: 0; }
  #mic.on { background: var(--mood); color: #101616; }

  /* mind */
  #thoughts { margin-top: 10px; }
  .thought { padding-left: 12px; border-left: 2px solid var(--tone, var(--line)); margin-bottom: 14px; overflow-wrap: anywhere; }
  .moves { color: var(--copper); font-size: 13px; }
  #facts { list-style: none; padding: 0; margin: 10px 0 12px; }
  #facts li { display: flex; gap: 8px; align-items: start; justify-content: space-between; padding: 6px 0; overflow-wrap: anywhere; }
  #facts li span { min-width: 0; }
  .small { font-size: 13px; padding: 2px 8px; color: var(--muted); }
  dl { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; margin: 10px 0 0; }
  dt { color: var(--muted); }
  dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }

  /* locked */
  #login { padding: 0 24px; max-width: 480px; width: 100%; margin: 0 auto; }
  #login .row { padding: 0; display: flex; gap: 8px; }
  .locked .deck { grid-template-columns: 1fr; }
  .locked .side, .locked .controls, .locked #log, .locked #composer, .locked #tabs { display: none; }
  .locked #talk { grid-template-rows: auto auto; align-content: center; gap: 20px; }
  .locked #core { width: min(400px, 48vh, 86vw); }

  #tabs { display: none; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

  @media (max-width: 1080px) {
    body { grid-template-rows: auto auto minmax(0, 1fr); }
    body.locked { grid-template-rows: auto minmax(0, 1fr); }
    #tabs { display: flex; gap: 8px; padding: 8px 16px; border-bottom: 1px solid var(--line); }
    #tabs button { flex: 1; }
    .deck { grid-template-columns: minmax(0, 1fr); }
    .deck > * { display: none; border: 0 !important; }
    body:not([data-tab=talk]) #talk { display: none; }
    body[data-tab=body] #body, body[data-tab=mind] #mind { display: block; width: 100%; max-width: 560px; margin: 0 auto; }
    #core { width: min(170px, 24vh); }
    #log { padding: 12px 16px; }
    form.row { padding: 10px 16px 14px; }
  }
  @media (max-width: 560px) {
    header { padding: 10px 16px; }
    .controls { margin-left: 0; width: 100%; }
    .controls button { flex: 1; padding: 7px 6px; }
  }
  @media (prefers-reduced-motion: reduce) { #eye { animation: none !important; } }
</style>
</head>
<body class="locked" data-tab="talk">
<header>
  <h1>AXIOM</h1>
  <span id="state">Locked</span>
  <div class="controls">
    <button id="voice" aria-pressed="false">Voice</button>
    <button id="auto" aria-pressed="false" title="Lets it act after each quiet minute. Every one is a paid Claude request.">Autonomy</button>
    <button id="lock">Lock</button>
  </div>
</header>
<nav id="tabs" aria-label="Panels">
  <button data-go="talk" aria-pressed="true">Talk</button>
  <button data-go="body" aria-pressed="false">Body</button>
  <button data-go="mind" aria-pressed="false">Mind</button>
</nav>
<div class="deck">
  <aside class="side" id="body">
    <section>
      <div class="head"><h2>Body</h2><span class="sub">Simulated, front view</span></div>
      <svg id="rig" viewBox="0 0 320 262" role="img" aria-label="Simulated robot body showing its current pose">
        <path class="frame" d="M160 70V88M120 96H200M120 96L138 196H182L200 96M126 122H194M131 148H189M135 172H185M138 196L128 252M182 196L192 252"/>
        <path class="limb" id="armR"/><path class="limb" id="armL"/>
        <g id="pivots"></g>
        <g id="head">
          <path class="plate" d="M141 14H179L186 28V56L174 72H146L134 56V28Z"/>
          <g id="face"><circle class="frame" cx="160" cy="40" r="13"/><circle id="eye" cx="160" cy="40" r="6" fill="#dd9a63"/></g>
        </g>
      </svg>
      <div id="joints"></div>
      <button id="hold" aria-pressed="false">Hold still</button>
    </section>
    <section>
      <h2>This session</h2>
      <dl>
        <dt>Replies</dt><dd id="sReplies">0</dd>
        <dt>Last reply took</dt><dd id="sTime">-</dd>
        <dt>Tokens in / out</dt><dd id="sTokens">0 / 0</dd>
        <dt>Estimated cost</dt><dd id="sCost">$0.0000</dd>
        <dt>Model</dt><dd id="sModel">-</dd>
      </dl>
    </section>
  </aside>
  <main id="talk">
    <div class="core"><canvas id="core" aria-hidden="true"></canvas></div>
    <form id="login">
      <p class="sub">Enter your ROBOT_TOKEN to wake it. The token stays in this tab and is forgotten when you close it.</p>
      <div class="row">
        <input type="password" id="token" aria-label="ROBOT_TOKEN" autocomplete="off" required>
        <button class="primary" id="unlock">Wake</button>
      </div>
      <p class="error" id="loginError" role="alert"></p>
    </form>
    <div id="log"></div>
    <form id="composer" class="row">
      <button type="button" id="mic" hidden title="Your browser's speech service turns your voice into text">Speak</button>
      <input type="text" id="message" aria-label="Message" placeholder="Say something" maxlength="2000" autocomplete="off">
      <button class="primary" id="send">Send</button>
    </form>
    <div class="sr" id="announce" aria-live="polite"></div>
  </main>
  <aside class="side" id="mind">
    <section>
      <div class="head"><h2>Inner voice</h2><span class="sub">Never spoken</span></div>
      <div id="thoughts"></div>
    </section>
    <section>
      <div class="head"><h2>Memory</h2><span class="sub" id="factCount"></span></div>
      <ul id="facts"></ul>
      <button class="small" id="erase">Erase everything</button>
    </section>
  </aside>
</div>
<script>
(function () {
  "use strict";
  var KEY = "robot_token", IDLE_MS = 60000, RELAX_MS = 20000;
  var MOODS = {
    amused: "#e3b95f", contemptuous: "#c39ad0", curious: "#6cc7bd", brooding: "#8ba6d6",
    irritated: "#ec8d6c", intrigued: "#93c878", calm: "#b9c9c3"
  };
  // Dollars per million tokens: input, output, cache read. Cache writes cost 1.25x input.
  var PRICES = {
    "claude-opus-5-6": [4, 20, 0.2], "claude-opus-5-5": [4, 20, 0.2], "claude-sonnet-5-6": [2, 10, 0.1]
  };
  // name: [min, max, neutral, degrees per second]
  var JOINTS = {
    head_pan: [45, 135, 90, 60], head_tilt: [70, 110, 90, 40],
    left_shoulder: [20, 120, 30, 45], left_elbow: [10, 120, 20, 60], left_wrist: [40, 140, 90, 90],
    right_shoulder: [20, 120, 30, 45], right_elbow: [10, 120, 20, 60], right_wrist: [40, 140, 90, 90]
  };
  var GESTURES = {
    nod: [{ head_tilt: -12 }, { head_tilt: 4 }, { head_tilt: 0 }],
    head_tilt: [{ head_pan: 8, head_tilt: 10 }, null],
    slow_shake: [{ head_pan: -15 }, { head_pan: 15 }, { head_pan: 0 }],
    open_hand: [{ right_shoulder: 25, right_elbow: 30, right_wrist: 20 }],
    point_forward: [{ right_shoulder: 60, right_elbow: 0 }],
    rest: [null]
  };
  var $ = function (id) { return document.getElementById(id); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
  var token = sessionStorage.getItem(KEY) || "";
  var busy = false, held = false, session = 0, idleTimer = 0, mood = "calm", state = "locked";
  var stats;

  function make(tag, cls, text, parent) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text) d.textContent = text;
    if (parent) parent.appendChild(d);
    return d;
  }
  function pressed(id, on) {
    if (on === undefined) return $(id).getAttribute("aria-pressed") === "true";
    $(id).setAttribute("aria-pressed", String(on));
  }
  function words(s) { return s.split("_").join(" "); }

  /* ---------- state ---------- */
  var LABELS = { locked: "Locked", idle: "Awake", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
  function show() {
    $("state").textContent = state === "locked" ? LABELS.locked
      : LABELS[state] + ", " + mood + (held ? ", holding still" : "");
    document.documentElement.style.setProperty("--mood", MOODS[mood] || MOODS.calm);
    if (calmMotion.matches) drawCore(0);
  }
  function setState(s) { state = s; show(); }
  function setMood(m) { mood = MOODS[m] ? m : "calm"; show(); }

  /* ---------- core: gear rings around an iris ---------- */
  var cv = $("core"), ctx = cv.getContext("2d"), spin = 0, open = 0.3, level = 0, eyeColor = "#dd9a63";
  var APERTURE = { locked: 0.1, idle: 0.5, listening: 0.95, thinking: 0.2, speaking: 0.62 };
  var SPEED = { locked: 0.03, idle: 0.1, listening: 0.05, thinking: 0.9, speaking: 0.25 };

  function gear(r, depth, teeth, turn, color, width) {
    ctx.beginPath();
    var step = Math.PI * 2 / teeth;
    for (var i = 0; i < teeth; i++) {
      var a = turn + i * step;
      ctx.arc(0, 0, r, a, a + step * 0.5);
      ctx.arc(0, 0, r + depth, a + step * 0.58, a + step * 0.92);
    }
    ctx.closePath();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function drawCore(dt) {
    var size = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!size) return;
    if (cv.width !== Math.round(size * dpr)) cv.width = cv.height = Math.round(size * dpr);
    var ease = dt ? 1 - Math.exp(-dt * 5) : 1;
    open += (APERTURE[state] - open) * ease;
    level += ((state === "speaking" ? 1 : 0) - level) * ease;
    if (!held) spin += dt * SPEED[state];
    var tone = MOODS[mood], k = size * dpr / 300;
    ctx.setTransform(k, 0, 0, k, cv.width / 2, cv.height / 2);
    ctx.clearRect(-150, -150, 300, 300);

    // Outer ticks swell while it speaks.
    ctx.strokeStyle = tone; ctx.lineWidth = 2; ctx.beginPath();
    for (var i = 0; i < 72; i++) {
      var a = i / 72 * Math.PI * 2, wave = Math.sin(i * 0.9 + spin * 26) * Math.sin(i * 0.37 - spin * 17);
      var len = 5 + level * 13 * Math.abs(wave);
      ctx.moveTo(Math.cos(a) * 126, Math.sin(a) * 126);
      ctx.lineTo(Math.cos(a) * (126 + len), Math.sin(a) * (126 + len));
    }
    ctx.stroke();
    gear(103, 9, 36, spin, "#dd9a63", 2);
    gear(84, 7, 24, -spin * 1.5, "#617573", 1.5);

    // Iris: each blade edge runs from the housing to the opening.
    var n = 9, r = 10 + open * 44, twist = 1.25 - open * 0.5, pts = [];
    ctx.strokeStyle = tone; ctx.lineWidth = 1.75;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2);
    for (var j = 0; j < n; j++) {
      var b = j / n * Math.PI * 2 + spin * 0.3;
      var p = [Math.cos(b + twist) * r, Math.sin(b + twist) * r];
      pts.push(p);
      ctx.moveTo(Math.cos(b) * 74, Math.sin(b) * 74); ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.beginPath();
    pts.forEach(function (q, m) { if (m) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fillStyle = "#0b1011"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = eyeColor; ctx.fill();
  }
  var last = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!calmMotion.matches) drawCore(dt);
    requestAnimationFrame(frame);
  }
  addEventListener("resize", function () { drawCore(0); });

  /* ---------- simulated body ---------- */
  var pose = {}, rows = {}, run = 0, relaxTimer = 0;
  Object.keys(JOINTS).forEach(function (n) {
    pose[n] = JOINTS[n][2];
    var row = make("div", "joint", "", $("joints"));
    make("span", "", words(n), row);
    var mark = make("i", "", "", make("div", "track", "", row));
    rows[n] = { row: row, mark: mark, value: make("b", "", "", row) };
  });
  function pivot() {
    var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("class", "pivot"); c.setAttribute("r", 5);
    return $("pivots").appendChild(c);
  }
  var pivots = [pivot(), pivot(), pivot(), pivot(), pivot(), pivot()];
  function drawArm(prefix, side, path, offset) {
    var rad = Math.PI / 180;
    var a = (pose[prefix + "_shoulder"] - 20) * 0.9 + 8;
    var b = a + (pose[prefix + "_elbow"] - 10) * 0.8;
    var c = b + (pose[prefix + "_wrist"] - 90) * 0.6;
    var p = [[160 + side * 44, 98]];
    [[a, 50], [b, 44], [c, 16]].forEach(function (s) {
      var q = p[p.length - 1];
      p.push([q[0] + side * Math.sin(s[0] * rad) * s[1], q[1] + Math.cos(s[0] * rad) * s[1]]);
    });
    $(path).setAttribute("d", "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L"));
    for (var i = 0; i < 3; i++) {
      pivots[offset + i].setAttribute("cx", p[i][0]); pivots[offset + i].setAttribute("cy", p[i][1]);
    }
  }
  function drawBody() {
    // Facing the viewer, so its right arm is on the left of the picture.
    drawArm("right", -1, "armR", 0); drawArm("left", 1, "armL", 3);
    $("face").setAttribute("transform", "translate(" + ((pose.head_pan - 90) * -0.24).toFixed(1) + " " + ((pose.head_tilt - 90) * -0.5).toFixed(1) + ")");
    Object.keys(JOINTS).forEach(function (n) {
      var j = JOINTS[n], r = rows[n];
      r.mark.style.left = (pose[n] - j[0]) / (j[1] - j[0]) * 100 + "%";
      r.value.textContent = Math.round(pose[n]) + "°";
      r.row.classList.toggle("limit", pose[n] <= j[0] || pose[n] >= j[1]);
    });
  }
  async function moveTo(targets, id) {
    var then = performance.now();
    while (id === run && !held) {
      var now = performance.now(), dt = Math.min(0.25, (now - then) / 1000), done = true;
      then = now;
      Object.keys(targets).forEach(function (n) {
        var j = JOINTS[n];
        if (!j) return;
        var goal = Math.min(j[1], Math.max(j[0], targets[n])), gap = goal - pose[n];
        var most = calmMotion.matches ? 999 : j[3] * dt;
        pose[n] += Math.max(-most, Math.min(most, gap));
        if (Math.abs(goal - pose[n]) > 0.01) done = false;
      });
      drawBody();
      if (done) return;
      await sleep(30);
    }
  }
  function neutral() {
    var t = {};
    Object.keys(JOINTS).forEach(function (n) { t[n] = JOINTS[n][2]; });
    return t;
  }
  async function perform(actions) {
    var id = ++run;
    clearTimeout(relaxTimer);
    for (var i = 0; i < actions.length && id === run && !held; i++) {
      var a = actions[i];
      if (a.type === "look") await moveTo({ head_pan: 90 + (a.pan || 0), head_tilt: 90 + (a.tilt || 0) }, id);
      else if (a.type === "arm") { var t = {}; t[a.arm + "_" + a.joint] = a.angle; await moveTo(t, id); }
      else if (a.type === "pause") await sleep((a.seconds || 0) * 1000);
      else if (a.type === "eyes") {
        eyeColor = a.color;
        $("eye").setAttribute("fill", a.color);
        $("eye").setAttribute("class", a.pattern || "steady");
        if (a.pattern === "off") eyeColor = "#334444";
      } else if (a.type === "gesture") {
        var steps = GESTURES[a.gesture] || [];
        for (var s = 0; s < steps.length; s++) {
          var goal = {};
          Object.keys(steps[s] || {}).forEach(function (n) { goal[n] = JOINTS[n][2] + steps[s][n]; });
          await moveTo(steps[s] ? goal : neutral(), id);
        }
      }
    }
    if (id === run) relaxTimer = setTimeout(function () { moveTo(neutral(), id); }, RELAX_MS);
  }
  function describe(a) {
    if (a.type === "look") return "looks " + (a.pan ? Math.abs(Math.round(a.pan)) + "° " + (a.pan < 0 ? "left" : "right") : "ahead")
      + (a.tilt ? ", " + Math.abs(Math.round(a.tilt)) + "° " + (a.tilt < 0 ? "down" : "up") : "");
    if (a.type === "arm") return "moves " + a.arm + " " + a.joint + " to " + Math.round(a.angle) + "°";
    if (a.type === "eyes") return a.pattern === "off" ? "eye off" : "eye " + a.color + " " + a.pattern;
    if (a.type === "gesture") return "gesture: " + words(a.gesture);
    return "pauses " + a.seconds + " s";
  }

  /* ---------- API ---------- */
  async function api(path, method, body) {
    var res = await fetch(path, {
      method: method || "GET",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var err = new Error(data.error || "the Worker returned error " + res.status);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /* ---------- panels ---------- */
  function toEnd() { $("log").scrollTop = $("log").scrollHeight; }
  function say(cls, text) { var d = make("div", cls, text, $("log")); toEnd(); return d; }
  function sayYou(text, past) { make("p", "", text, make("div", past ? "you past" : "you", "", $("log"))); toEnd(); }

  function addThought(r) {
    var none = $("thoughts").querySelector(".note");
    if (none) none.remove();
    var d = make("div", "thought");
    d.style.setProperty("--tone", MOODS[r.mood] || MOODS.calm);
    make("div", "sub", new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ", " + r.mood, d);
    make("div", "", r.thought || "(nothing)", d);
    var moves = (r.actions || []).map(describe);
    if (moves.length) make("div", "moves", moves.join("; "), d);
    (r.remembered || []).forEach(function (f) { make("div", "sub", "Saved to memory: " + f, d); });
    $("thoughts").prepend(d);
    while ($("thoughts").children.length > 40) $("thoughts").lastChild.remove();
  }

  function showFacts(facts) {
    $("facts").textContent = "";
    $("factCount").textContent = facts.length + " of 60";
    if (!facts.length) make("li", "note", "Nothing long-term yet. Tell it your name.", $("facts"));
    facts.slice().reverse().forEach(function (f) {
      var li = make("li", "", "", $("facts"));
      make("span", "", f, li);
      var b = make("button", "small", "Forget", li);
      b.setAttribute("aria-label", "Forget: " + f);
      b.addEventListener("click", async function () {
        var mine = session;
        b.disabled = true;
        try {
          var m = await api("/memory/forget", "POST", { fact: f });
          if (mine === session) showFacts(m.facts);
        } catch (e) { b.disabled = false; if (mine === session) say("error", "Couldn't forget that: " + e.message); }
      });
    });
  }
  var facts = [];

  function resetStats() { stats = { replies: 0, inTok: 0, outTok: 0, cost: 0, known: true, ms: 0, model: "" }; showStats(); }
  function showStats() {
    $("sReplies").textContent = stats.replies;
    $("sTime").textContent = stats.ms ? (stats.ms / 1000).toFixed(1) + " s" : "-";
    $("sTokens").textContent = stats.inTok.toLocaleString() + " / " + stats.outTok.toLocaleString();
    $("sCost").textContent = stats.known ? "$" + stats.cost.toFixed(4) : "unknown price";
    $("sModel").textContent = stats.model ? stats.model.replace("claude-", "") : "-";
  }
  function count(r, ms) {
    var u = r.usage || {}, p = PRICES[r.model];
    var plain = u.input_tokens || 0, wrote = u.cache_creation_input_tokens || 0, read = u.cache_read_input_tokens || 0, out = u.output_tokens || 0;
    stats.replies++; stats.ms = ms; stats.model = r.model || "";
    stats.inTok += plain + wrote + read; stats.outTok += out;
    if (p) stats.cost += (plain * p[0] + wrote * p[0] * 1.25 + read * p[2] + out * p[1]) / 1e6;
    else stats.known = false;
    showStats();
  }

  /* ---------- speaking ---------- */
  async function speak(text, mine) {
    setState("speaking");
    $("announce").textContent = text;
    var d = say("ai", ""), spoken = Promise.resolve();
    if (pressed("voice") && window.speechSynthesis) {
      spoken = new Promise(function (done) {
        var u = new SpeechSynthesisUtterance(text);
        u.rate = 0.85; u.pitch = 0.6; u.onend = u.onerror = done;
        speechSynthesis.speak(u);
        setTimeout(done, 3000 + text.length * 120); // some browsers never report the end
      });
    }
    if (calmMotion.matches) d.textContent = text;
    else for (var i = 2; mine === session; i += 2) {
      d.textContent = text.slice(0, i);
      toEnd();
      if (i >= text.length) break;
      await sleep(30);
    }
    toEnd();
    await spoken;
  }

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (!pressed("auto") || !token) return;
    idleTimer = setTimeout(function () {
      if (document.hidden || busy || state === "listening" || $("message").value) scheduleIdle();
      else think("idle", "It has been quiet for a minute.");
    }, IDLE_MS);
  }

  async function think(kind, text) {
    if (busy) return;
    busy = true;
    var mine = session, began = performance.now();
    clearTimeout(idleTimer);
    $("send").disabled = $("mic").disabled = true;
    setState("thinking");
    try {
      var r = await api("/think", "POST", { event: { type: kind, text: text }, body: { estop: held } });
      if (mine === session) {
        count(r, performance.now() - began);
        setMood(r.mood);
        addThought(r);
        if ((r.remembered || []).length) { facts = facts.concat(r.remembered).slice(-60); showFacts(facts); }
        if (!held) perform(r.actions || []);
        if (r.say) await speak(r.say, mine);
        else if (kind !== "idle") say("silent", "It stays silent.");
      }
    } catch (e) {
      if (mine === session) {
        if (e.status === 401) lock("That token no longer works.");
        else say("error", "No reply: " + e.message);
      }
    }
    busy = false;
    $("send").disabled = $("mic").disabled = false;
    if (mine === session) { setState("idle"); scheduleIdle(); }
  }

  /* ---------- lock and unlock ---------- */
  function wake(m) {
    sessionStorage.setItem(KEY, token);
    document.body.classList.remove("locked");
    $("login").hidden = true;
    resetStats();
    facts = m.facts || [];
    showFacts(facts);
    make("div", "note", "Its thoughts appear here after each reply.", $("thoughts"));
    (m.recent || []).forEach(function (r) {
      var lead = "Someone said to you: ", heard = r.kind ? r.kind === "heard" && r.text
        : r.event.indexOf(lead) === 0 && r.event.slice(lead.length + 1, -1);
      if (heard) sayYou(heard, true);
      if (r.said) say("ai past", r.said);
    });
    if ((m.recent || []).length) say("note", "Earlier conversation above.");
    setMood(m.mood);
    setState("idle");
    drawBody();
    toEnd();
    $("message").focus();
  }
  function lock(message) {
    session++; run++;
    token = "";
    sessionStorage.removeItem(KEY);
    clearTimeout(idleTimer); clearTimeout(relaxTimer);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (rec) rec.abort();
    pressed("auto", false); setHold(false);
    ["log", "thoughts", "facts", "announce"].forEach(function (id) { $(id).textContent = ""; });
    document.body.classList.add("locked");
    document.body.dataset.tab = "talk"; markTab();
    $("login").hidden = false;
    $("loginError").textContent = message || "";
    $("token").value = "";
    $("message").value = "";
    mood = "calm";
    setState("locked");
    $("token").focus();
  }
  async function unlock() {
    $("unlock").disabled = true;
    $("loginError").textContent = "";
    try { wake(await api("/memory")); } catch (e) {
      lock(e.status === 401 ? "That token doesn't match the ROBOT_TOKEN secret on the Worker." : "Couldn't connect: " + e.message);
    }
    $("unlock").disabled = false;
  }

  /* ---------- controls ---------- */
  function setHold(on) {
    held = on;
    pressed("hold", on);
    $("hold").textContent = on ? "Release" : "Hold still";
    if (on) { run++; clearTimeout(relaxTimer); }
    show();
  }
  function markTab() {
    document.querySelectorAll("#tabs button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.go === document.body.dataset.tab));
    });
    drawCore(0);
  }
  $("tabs").addEventListener("click", function (e) {
    if (!e.target.dataset.go) return;
    document.body.dataset.tab = e.target.dataset.go;
    markTab(); toEnd();
  });
  $("login").addEventListener("submit", function (e) {
    e.preventDefault();
    token = $("token").value.trim();
    if (token) unlock();
  });
  function send() {
    var text = $("message").value.trim();
    if (!text || busy) return;
    $("message").value = "";
    sayYou(text);
    think("heard", text);
  }
  $("composer").addEventListener("submit", function (e) { e.preventDefault(); send(); });
  $("lock").addEventListener("click", function () { lock(""); });
  $("hold").addEventListener("click", function () {
    setHold(!held);
    if (!held) perform([{ type: "gesture", gesture: "rest" }]);
  });
  $("auto").addEventListener("click", function () { pressed("auto", !pressed("auto")); scheduleIdle(); });
  $("voice").addEventListener("click", function () {
    pressed("voice", !pressed("voice"));
    if (!pressed("voice") && window.speechSynthesis) speechSynthesis.cancel();
  });
  $("erase").addEventListener("click", async function () {
    if (!confirm("Erase every memory and the saved conversation? This can't be undone.")) return;
    var mine = session;
    try {
      await api("/memory", "DELETE");
      if (mine !== session) return;
      facts = []; showFacts(facts);
      $("log").textContent = "";
      say("note", "Everything it remembered has been erased.");
    } catch (e) { if (mine === session) say("error", "Couldn't erase: " + e.message); }
  });

  /* ---------- microphone ---------- */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  if (Rec) {
    $("mic").hidden = false;
    $("mic").addEventListener("click", function () {
      if (rec) { rec.stop(); return; }
      if (busy) return;
      rec = new Rec();
      rec.lang = navigator.language || "en-US";
      rec.interimResults = true;
      rec.onresult = function (e) {
        $("message").value = Array.from(e.results).map(function (x) { return x[0].transcript; }).join("");
      };
      rec.onerror = function (e) {
        if (e.error === "not-allowed") say("error", "The browser blocked the microphone. Allow it for this site and try again.");
        else if (e.error !== "aborted" && e.error !== "no-speech") say("error", "Couldn't hear you: " + e.error);
      };
      rec.onend = function () {
        rec = null;
        $("mic").classList.remove("on"); $("mic").textContent = "Speak";
        if (state !== "listening") return;
        setState("idle");
        send();
      };
      $("mic").classList.add("on"); $("mic").textContent = "Stop";
      setState("listening");
      rec.start();
    });
  }

  drawBody(); show(); drawCore(0);
  requestAnimationFrame(frame);
  if (token) unlock(); else $("token").focus();
})();
</script>
</body>
</html>`;
