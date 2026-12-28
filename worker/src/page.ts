// The browser dashboard, served at "/". It holds no secrets: the visitor types
// the ROBOT_TOKEN, which is kept in that browser tab only and sent to the API.
// Everything the AI says is inserted with textContent, never as HTML.
//
// The body view is a SIMULATION. JOINTS and GESTURES below mirror
// robot/config.yaml and robot/safety.py; change them together.
//
// The theme is grey on purpose: the only colour is the eye, the mood light
// and errors.
//
// The page is one template literal: no backticks, backslashes or dollar-brace
// inside it, apart from the three places workspace.ts is dropped in.

import { WORK_CSS, WORK_HTML, WORK_JS } from "./workspace";

export const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AXIOM</title>
<meta name="theme-color" content="#15171a">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" href="/icon-192.png">
<link rel="apple-touch-icon" href="/icon-192.png">
<style>
  :root {
    color-scheme: dark;
    --bg: #141618; --panel: #202326; --raise: #2c3034; --line: #596067; --edge: #8c949b;
    --text: #eef0f1; --muted: #a9b0b6; --bright: #fff; --mood: #b9c9c3; --alarm: #f2a08c;
    --display: Bahnschrift, "DIN Alternate", "Avenir Next Condensed", "Roboto Condensed", system-ui, sans-serif;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body {
    margin: 0; height: 100dvh; overflow: hidden; background: var(--bg); color: var(--text);
    font: 14px/1.5 system-ui, "Segoe UI", sans-serif;
  }
  #backdrop { position: fixed; inset: 0; width: 100%; height: 100%; }
  button, input {
    font: inherit; color: inherit; background: var(--raise);
    border: 1px solid var(--line); border-radius: 3px; padding: 6px 12px;
  }
  button { cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--bright); }
  button:disabled { opacity: .5; cursor: default; }
  :focus-visible { outline: 2px solid var(--bright); outline-offset: 2px; }
  svg.icon { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; display: block; }
  h1, h2 { font-family: var(--display); font-weight: 600; margin: 0; }
  h2 { font-size: 17px; }
  .sub { color: var(--muted); font-size: 12.5px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }

  .deck {
    position: relative; height: 100%; display: grid; gap: 14px; padding: 14px 16px 14px 0;
    grid-template-columns: 88px minmax(280px, 340px) minmax(0, 1fr) minmax(290px, 350px);
  }
  .col { display: flex; flex-direction: column; gap: 14px; min-height: 0; }

  /* side menu */
  #rail { display: flex; flex-direction: column; gap: 4px; padding: 4px 0 0 10px; }
  #rail button {
    display: grid; justify-items: center; gap: 3px; padding: 9px 2px; font-size: 12px;
    background: none; border: 0; color: var(--muted); position: relative;
  }
  #rail button:hover { color: var(--bright); }
  #rail button[aria-current=true] { color: var(--bright); }
  #rail button[aria-current=true]::before {
    content: ""; position: absolute; left: -10px; top: 20%; bottom: 20%; width: 3px;
    background: var(--bright); box-shadow: 0 0 12px var(--bright);
  }

  /* angled panels: the outer shape is the edge, ::before is the face */
  .panel {
    position: relative; isolation: isolate; padding: 16px 20px; min-height: 0;
    display: flex; flex-direction: column; flex: 1 1 0;
    clip-path: var(--cut); background: linear-gradient(150deg, var(--edge), #42484d 45%, var(--line));
  }
  .panel::before {
    content: ""; position: absolute; inset: 1.5px; z-index: -1; clip-path: var(--cut);
    background: linear-gradient(165deg, #2a2e32, var(--panel) 38%, #191b1e);
  }
  .panel.fit { flex: none; }
  #chat { --cut: polygon(0 0, calc(100% - 46px) 0, 100% 26px, 100% calc(100% - 26px), calc(100% - 26px) 100%, 0 100%); flex-grow: 2; }
  #session { --cut: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 26px 100%, 0 calc(100% - 26px)); }
  #body { --cut: polygon(46px 0, 100% 0, 100% 100%, 22px 100%, 0 calc(100% - 22px), 0 26px); }
  #mind { --cut: polygon(22px 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%, 0 22px); }
  #memory { --cut: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 46px 100%, 0 calc(100% - 26px)); }
  #body .head, #mind .head { padding-left: 14px; }
  .scroll { overflow-y: auto; flex: 1; min-height: 0; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }

  /* an opened panel covers the centre */
  .panel.open {
    position: absolute; z-index: 2; top: 14px; bottom: 90px; padding: 24px 30px;
    left: calc(116px + clamp(280px, 24vw, 340px)); right: calc(30px + clamp(290px, 24vw, 350px));
  }
  body:not([data-view=home]) :is(#links, #actions, #caption, #install) { visibility: hidden; }
  .close { display: none; }
  .open .close { display: block; }

  /* chat */
  #log > div { margin: 0 0 14px; overflow-wrap: anywhere; }
  .you p { margin: 0 0 0 auto; width: fit-content; max-width: 88%; background: var(--raise); padding: 6px 11px; border-radius: 3px; }
  .ai { font-size: 15px; white-space: pre-wrap; padding-left: 11px; border-left: 2px solid var(--edge); }
  .past { opacity: .75; }
  .silent, .note { color: var(--muted); font-size: 13px; }
  .error { color: var(--alarm); }
  .open #log { font-size: 16px; } .open .ai { font-size: 18px; }

  /* session */
  .gauges { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: center; }
  .gauge svg { width: 74px; display: block; margin: 0 auto 2px; }
  .gauge circle { fill: none; stroke: var(--raise); stroke-width: 5; }
  .gauge .fill { stroke: var(--text); transform: rotate(-90deg); transform-origin: center; transition: stroke-dashoffset .5s; }
  .gauge text { fill: var(--text); font: 600 17px var(--display); text-anchor: middle; }
  #spark { width: 100%; height: 34px; display: block; margin: 2px 0 6px; }
  #spark path { fill: none; stroke: var(--text); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
  dl { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; margin: 8px 0 0; }
  dt { color: var(--muted); }
  dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }

  /* centre */
  #home { display: flex; flex-direction: column; align-items: center; min-height: 0; min-width: 0; gap: 8px; }
  .top { width: 100%; text-align: center; padding-top: 4px; }
  h1 { font-size: 27px; line-height: 1.2; }
  #state { color: var(--muted); font-size: 15px; }
  #state::before {
    content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px;
    background: var(--mood); box-shadow: 0 0 10px var(--mood);
  }
  #wave { width: min(340px, 80%); height: 38px; display: block; margin: 4px auto 0; }
  .core { flex: 1; min-height: 150px; width: 100%; position: relative; }
  #core { position: absolute; inset: 0; width: 100%; height: 100%; }
  #caption { max-width: 620px; max-height: 5.8em; overflow-y: auto; text-align: center; font-size: 18px; line-height: 1.42; margin: 0; padding: 0 12px; }
  #caption.error { font-size: 15px; }
  .strip { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  #actions button { display: flex; align-items: center; gap: 7px; background: #24282bd9; padding-inline: 8px; }
  #actions { gap: 5px; }
  #actions button[aria-pressed=true] { background: var(--text); border-color: var(--text); color: #15171a; }
  #actions #hold[aria-pressed=true] { background: var(--alarm); border-color: var(--alarm); }
  #links a, #links button {
    display: flex; align-items: center; gap: 7px; color: var(--muted); text-decoration: none; background: none; border: 0; padding: 4px 6px; border-radius: 3px;
  }
  #links a:hover, #links button:hover { color: var(--bright); }
  .tile { display: grid; place-items: center; width: 24px; height: 24px; background: var(--raise); border: 1px solid var(--line); border-radius: 3px; font: 600 14px var(--display); color: var(--text); }
  #composer {
    --cut: polygon(22px 0, calc(100% - 22px) 0, 100% 50%, calc(100% - 22px) 100%, 22px 100%, 0 50%);
    position: relative; isolation: isolate; width: 100%; max-width: 680px; display: flex; align-items: center; gap: 8px;
    padding: 9px 34px; margin-top: 4px; clip-path: var(--cut); background: var(--edge);
  }
  #composer::before { content: ""; position: absolute; inset: 1.5px; z-index: -1; clip-path: var(--cut); background: #1d2023; }
  #composer input { flex: 1; min-width: 0; background: none; border: 0; font-size: 16px; padding: 8px 4px; }
  #composer input:focus { outline: none; }
  #composer:focus-within { background: var(--bright); }
  #composer button { padding: 8px 10px; }
  #mic.on { background: var(--text); color: #15171a; }
  #send, #unlock, #saveLink { background: var(--text); border-color: var(--text); color: #15171a; font-weight: 600; }

  /* clock and body */
  .clock { display: flex; align-items: baseline; justify-content: flex-end; gap: 12px; padding: 0 4px; }
  #time { font: 600 30px/1.1 var(--display); font-variant-numeric: tabular-nums; }
  .bodygrid { display: grid; grid-template-columns: 42% 1fr; gap: 10px; align-items: center; }
  #rig { display: block; width: 100%; height: auto; }
  #rig .frame { fill: none; stroke: #8f979d; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
  #rig .limb { fill: none; stroke: #e4e8ea; stroke-width: 7; stroke-linejoin: round; stroke-linecap: round; }
  #rig .pivot { fill: var(--panel); stroke: #e4e8ea; stroke-width: 2; }
  #rig .plate { fill: var(--raise); stroke: #c2c8cc; stroke-width: 2.5; }
  #eye.pulse { animation: pulse 1.8s ease-in-out infinite; }
  #eye.flicker { animation: pulse .7s steps(3) infinite; }
  #eye.off { fill: #3a3f43 !important; }
  @keyframes pulse { 50% { opacity: .35; } }
  .joint { display: grid; grid-template-columns: 82px 1fr 32px; align-items: center; gap: 6px; font-size: 12px; height: 20px; }
  .joint span { color: var(--muted); white-space: nowrap; }
  .joint b { font-weight: 500; text-align: right; font-variant-numeric: tabular-nums; }
  .track { height: 2px; background: var(--line); position: relative; }
  .track i { position: absolute; top: -4px; width: 3px; height: 10px; margin-left: -1px; background: var(--bright); }
  .joint.limit i { background: var(--alarm); }
  .joint.limit b { color: var(--alarm); }
  .open .bodygrid { flex: 1; gap: 24px; }
  .open .joint { grid-template-columns: 105px 1fr 40px; font-size: 14px; height: 32px; }

  /* weather */
  #weather { --cut: polygon(22px 0, calc(100% - 46px) 0, 100% 26px, 100% 100%, 0 100%, 0 22px); }
  #weather .head { padding-left: 10px; padding-right: 30px; margin-bottom: 4px; }
  #weather .row { display: flex; gap: 6px; } #weather .row input { flex: 1; min-width: 0; }
  #matches { display: flex; flex-wrap: wrap; gap: 6px; } #matches:not(:empty) { margin-top: 8px; }
  #matches button { white-space: normal; text-align: left; color: var(--text); }
  .now { display: flex; align-items: center; gap: 9px; line-height: 1.3; }
  .now .icon { width: 36px; height: 36px; }
  #temp { font: 600 32px/1.1 var(--display); }
  #days { display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; font-size: 12.5px; margin-top: 6px; }
  #days .icon { margin: 1px auto; }
  #credit { font-size: 11px; }
  #weatherNote { margin: 4px 0 0; } #weatherNote:empty { display: none; }
  .open .now .icon { width: 84px; height: 84px; } .open #temp { font-size: 68px; } .open .now { gap: 16px; font-size: 18px; margin: 14px 0; }
  .open #feels, .open #days { font-size: 15px; } .open #days { margin: 26px 0; } .open #days .icon { width: 38px; height: 38px; margin: 8px auto; }

  /* tasks */
  #tasks { --cut: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 26px 100%, 0 calc(100% - 26px)); }
  #session:not(.open) { display: none; }
  #session.open { overflow-y: auto; }
  #taskList { list-style: none; padding: 0; margin: 0; }
  #taskList li { display: flex; gap: 9px; align-items: start; padding: 5px 0; }
  #taskList label { flex: 1; min-width: 0; display: flex; gap: 9px; align-items: start; cursor: pointer; overflow-wrap: anywhere; }
  #taskList input { accent-color: var(--text); width: 16px; height: 16px; margin: 3px 0 0; flex: none; }
  #taskList .done { color: var(--muted); text-decoration: line-through; }
  #taskList .late { color: var(--alarm); }
  #taskForm { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; margin-top: 8px; padding-left: 12px; }
  #taskText { grid-column: 1 / -1; }
  #taskDue { min-width: 0; font-size: 12.5px; }
  .sources { font-size: 12.5px; margin-top: 7px; white-space: normal; color: var(--muted); }
  .sources a { color: var(--muted); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sources a:hover { color: var(--bright); }

  /* thoughts and memory */
  .thought { padding-left: 11px; border-left: 2px solid var(--line); margin-bottom: 12px; overflow-wrap: anywhere; }
  .thought:first-child { border-color: var(--bright); }
  .moves { color: var(--muted); font-size: 12.5px; }
  #facts { list-style: none; padding: 0; margin: 0; }
  #facts li { display: flex; gap: 8px; align-items: start; justify-content: space-between; padding: 5px 0; overflow-wrap: anywhere; }
  #facts li span { min-width: 0; }
  .small { font-size: 12.5px; padding: 2px 8px; color: var(--muted); white-space: nowrap; }
  #erase { align-self: flex-end; margin-top: 8px; }

${WORK_CSS}
  dialog { background: var(--panel); color: var(--text); border: 1px solid var(--edge); border-radius: 3px; width: min(380px, 90vw); padding: 22px; }
  dialog::backdrop { background: #000a; }
  dialog label { display: block; margin: 12px 0; } dialog input { width: 100%; margin-top: 4px; }
  dialog ul { list-style: none; padding: 0; margin: 14px 0; }
  dialog li { display: flex; justify-content: space-between; gap: 8px; padding: 4px 0; }

  /* locked */
  #login { width: 100%; max-width: 460px; padding: 0 20px 8vh; text-align: center; }
  #login .row { display: flex; gap: 8px; }
  #login input { flex: 1; min-width: 0; }
  .locked .deck { grid-template-columns: 1fr; padding: 14px; }
  .locked #rail, .locked .col, .locked #actions, .locked #links, .locked #composer, .locked #caption, .locked #wave { display: none; }
  .locked .core { max-height: 60vh; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

  @media (max-height: 800px) and (min-width: 1101px) {
    .panel { padding: 12px 18px; } .joint { height: 18px; } #wave { height: 28px; }
    .gauge svg { width: 60px; }
    #weather:not(.open) #days, #weather:not(.open) #feels { display: none; }
  }
  @media (max-width: 1100px) {
    .deck { display: flex; flex-direction: column; padding: 12px 12px 0; gap: 8px; }
    .col { display: contents; }
    .panel, .clock { display: none; }
    .panel.open { display: flex; position: relative; inset: auto; flex: 1; width: 100%; max-width: 640px; margin: 0 auto; padding: 18px 20px; }
    .close { display: none !important; }
    #home { flex: 1; }
    body:not([data-view=home]):not([data-view=chat]) #home { display: none; }
    body[data-view=chat] #home { flex: none; order: 3; }
    body[data-view=chat] #home > :not(#composer) { display: none; }
    #rail { order: 4; flex-direction: row; padding: 0; border-top: 1px solid var(--line); }
    #rail button { flex: 1; min-width: 0; padding: 8px 0 10px; }
    #rail button[aria-current=true]::before { left: 25%; right: 25%; top: -1px; bottom: auto; width: auto; height: 3px; }
    #caption { font-size: 17px; }
    .open .bodygrid { grid-template-columns: 1fr; align-content: start; overflow-y: auto; }
    .open #rig { max-height: 36vh; }
    .open .joint { height: 26px; }
  }
  @media (max-width: 560px) {
    #actions { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; gap: 6px; }
    #actions button { flex: 1; min-width: 0; flex-direction: column; gap: 2px; padding: 6px 0; font-size: 12px; }
    #rail { gap: 0; } #rail button { font-size: 10px; letter-spacing: -.01em; }
    #composer { padding: 8px 26px; }
    .locked .core { max-height: 48vh; }
  }
  @media (prefers-reduced-motion: reduce) { #eye { animation: none !important; } .gauge .fill { transition: none; } }
</style>
</head>
<body class="locked" data-view="home">
<canvas id="backdrop" aria-hidden="true"></canvas>
<div class="deck">
  <nav id="rail" aria-label="Panels">
    <button data-view="home" data-icon="home" aria-current="true">Home</button>
    <button data-view="chat" data-icon="chat">Chat</button>
    <button data-view="tasks" data-icon="tasks">Tasks</button>
    <button data-view="projects" data-icon="projects">Projects</button>
    <button data-view="body" data-icon="body">Body</button>
    <button data-view="mind" data-icon="mind">Mind</button>
    <button data-view="memory" data-icon="memory">Memory</button>
    <button data-view="weather" data-icon="weather">Weather</button>
    <button data-view="session" data-icon="session">Session</button>
  </nav>

  <div class="col">
    <section class="panel" id="chat">
      <div class="head"><h2>Chat</h2><button class="small close">Close</button></div>
      <div id="log" class="scroll"></div>
    </section>
    <section class="panel" id="tasks">
      <div class="head"><h2>Tasks</h2><span class="sub" id="taskCount"></span><button class="small close">Close</button></div>
      <ul id="taskList" class="scroll"></ul>
      <form id="taskForm">
        <input id="taskText" aria-label="New task" placeholder="Add a task" maxlength="200" autocomplete="off" required>
        <input id="taskDue" type="datetime-local" aria-label="Remind me at (optional)" title="Remind me at (optional)">
        <button>Add</button>
      </form>
    </section>
    <section class="panel fit" id="session">
      <div class="head"><h2>Session</h2><button class="small close">Close</button></div>
      <div class="gauges">
        <div class="gauge"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32"/><circle class="fill" id="gFacts" cx="37" cy="37" r="32"/><text x="37" y="43" id="tFacts">0</text></svg><span class="sub">Facts, of 60</span></div>
        <div class="gauge"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32"/><circle class="fill" id="gRecent" cx="37" cy="37" r="32"/><text x="37" y="43" id="tRecent">0</text></svg><span class="sub">Recent moments, of 16</span></div>
      </div>
      <dl>
        <dt>Replies</dt><dd id="sReplies">0</dd>
        <dt>Last reply took</dt><dd id="sTime">-</dd>
      </dl>
      <svg id="spark" viewBox="0 0 100 34" preserveAspectRatio="none" role="img" aria-label="Reply times this session"><path/></svg>
      <dl>
        <dt>Tokens in / out</dt><dd id="sTokens">0 / 0</dd>
        <dt>Estimated cost</dt><dd id="sCost">$0.0000</dd>
        <dt>Model</dt><dd id="sModel">-</dd>
      </dl>
    </section>
  </div>

  <main id="home">
    <div class="top">
      <h1 id="greeting">AXIOM</h1>
      <span id="state">Locked</span>
      <canvas id="wave" aria-hidden="true"></canvas>
    </div>
    <div class="core"><canvas id="core" aria-hidden="true"></canvas></div>
    <form id="login">
      <p class="sub">Enter your ROBOT_TOKEN to wake it. The token stays in this window and is forgotten when you close it.</p>
      <div class="row">
        <input type="password" id="token" aria-label="ROBOT_TOKEN" autocomplete="off" required>
        <button id="unlock">Wake</button>
      </div>
      <p class="error" id="loginError" role="alert"></p>
    </form>
    <button id="install" class="small" hidden>Install AXIOM as an app</button>
    <p id="caption"></p>
    <div class="strip" id="actions">
      <button id="ears" data-icon="ears" aria-pressed="false" hidden title="Listens for its name. Your browser's speech service hears the microphone while this is on.">Hands-free</button>
      <button id="brief" data-icon="brief">Briefing</button>
      <button id="voice" data-icon="voice" aria-pressed="false">Voice</button>
      <button id="auto" data-icon="auto" aria-pressed="false" title="Lets it act after each quiet minute. Every one is a paid Claude request.">Autonomy</button>
      <button id="hold" data-icon="hold" aria-pressed="false" title="Freezes the simulated body">Hold still</button>
      <button id="lock" data-icon="lock">Lock</button>
    </div>
    <div class="strip" id="links"></div>
    <form id="composer">
      <button type="button" id="mic" data-icon="mic" hidden aria-label="Speak" title="Your browser's speech service turns your voice into text"></button>
      <input type="text" id="message" aria-label="Message" placeholder="Talk to AXIOM" maxlength="2000" autocomplete="off">
      <button id="send">Send</button>
    </form>
    <div class="sr" id="announce" aria-live="polite"></div>
  </main>

  <div class="col">
    <div class="clock"><span class="sub" id="date"></span><span id="time"></span></div>
    <section class="panel fit" id="weather">
      <div class="head"><h2>Weather</h2><button class="small" id="placeEdit" hidden>Change city</button><button class="small close">Close</button></div>
      <form id="placeForm">
        <div class="row"><input id="city" aria-label="City" placeholder="Your city" maxlength="80" autocomplete="off" required><button>Set</button><button type="button" id="placeCancel" hidden>Cancel</button></div>
        <div id="matches"></div>
      </form>
      <div id="weatherNow" hidden>
        <div class="now">
          <span id="skyIcon"></span><span id="temp"></span><button class="small" id="units"></button>
          <div><div id="sky"></div><div class="sub" id="placeName"></div></div>
        </div>
        <div class="sub" id="feels"></div>
        <div id="days"></div>
        <a class="sub" id="credit" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo.com</a>
      </div>
      <p class="sub" id="weatherNote" role="status"></p>
    </section>
    <section class="panel fit" id="body">
      <div class="head"><h2>Body</h2><span class="sub">Simulated</span><button class="small close">Close</button></div>
      <div class="bodygrid">
        <svg id="rig" viewBox="30 8 260 250" role="img" aria-label="Simulated robot body, front view, showing its current pose">
          <path class="frame" d="M160 70V88M120 96H200M120 96L138 196H182L200 96M126 122H194M131 148H189M135 172H185M138 196L128 252M182 196L192 252"/>
          <path class="limb" id="armR"/><path class="limb" id="armL"/>
          <g id="pivots"></g>
          <g id="head">
            <path class="plate" d="M141 14H179L186 28V56L174 72H146L134 56V28Z"/>
            <g id="face"><circle class="frame" cx="160" cy="40" r="13"/><circle id="eye" cx="160" cy="40" r="6" fill="#ffffff"/></g>
          </g>
        </svg>
        <div id="joints"></div>
      </div>
    </section>
    <section class="panel" id="mind">
      <div class="head"><h2>Inner voice</h2><span class="sub">Never spoken</span><button class="small close">Close</button></div>
      <div id="thoughts" class="scroll"></div>
    </section>
    <section class="panel" id="memory">
      <div class="head"><h2>Memory</h2><span class="sub" id="factCount"></span><button class="small close">Close</button></div>
      <ul id="facts" class="scroll"></ul>
      <button class="small" id="erase">Erase everything</button>
    </section>
  </div>
${WORK_HTML}
</div>

<dialog id="linkBox" aria-labelledby="linkTitle">
  <h2 id="linkTitle">Shortcuts</h2>
  <ul id="linkList"></ul>
  <form id="linkForm">
    <label>Name<input id="linkName" maxlength="24" required></label>
    <label>Web address<input id="linkUrl" type="url" placeholder="https://" required></label>
    <p class="error" id="linkError" role="alert"></p>
    <button id="saveLink">Add shortcut</button> <button type="button" id="closeLinks">Done</button>
  </form>
</dialog>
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
  var SEARCH_PRICE = 0.01; // dollars per web search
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
    tick();
    if (calmMotion.matches) drawCore(0);
  }
  function setState(s) { state = s; show(); }
  function setMood(m) { mood = MOODS[m] ? m : "calm"; show(); }
  function tick() {
    var now = new Date(), h = now.getHours();
    $("time").textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    $("date").textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
    $("greeting").textContent = state === "locked" ? "AXIOM is asleep"
      : h < 5 ? "Still up, maker?" : h < 12 ? "Good morning, maker" : h < 18 ? "Good afternoon, maker" : "Good evening, maker";
  }
  setInterval(tick, 5000);

  /* ---------- icons ---------- */
  var ICONS = {
    home: "M12 3l8 5v8l-8 5-8-5V8zM12 9a3 3 0 100 6 3 3 0 000-6", chat: "M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5",
    body: "M9 3h6v5H9zM12 8v3M6 11h12M8 11l1 7h6l1-7M6 11l-2 6M18 11l2 6M10 18v3M14 18v3",
    mind: "M12 4a8 8 0 108 8M12 8a4 4 0 104 4M12 12h.01M16 4l4 4M20 4l-4 4",
    memory: "M5 5h14v4H5zM5 10h14v4H5zM5 15h14v4H5zM8 7h.01M8 12h.01M8 17h.01", session: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
    voice: "M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11", auto: "M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 100 6 3 3 0 000-6",
    weather: "M8 8a4 4 0 017-2.6M10 1.5v2M4 4l1.5 1.5M2 10h2M9 20h9a3.5 3.5 0 000-7 5 5 0 00-9.5 1A3 3 0 009 20z",
    projects: "M3 6h6l2 3h10v10H3zM3 12h18", tasks: "M4 6l2 2 3-4M4 14l2 2 3-4M12 7h8M12 15h8M12 20h5", ears: "M4 11a8 8 0 0116 0v6M4 12v5h3v-5zM17 12v5h3v-5zM20 17a4 4 0 01-4 4h-3", brief: "M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3",
    hold: "M8 5v14M16 5v14", lock: "M6 11h12v9H6zM9 11V8a3 3 0 016 0v3", mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3M6 11a6 6 0 0012 0M12 17v4"
  };
  document.querySelectorAll("[data-icon]").forEach(function (b) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "icon"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", ICONS[b.dataset.icon]);
    s.appendChild(p); b.prepend(s);
  });

  /* ---------- core: steel plates, gears and an iris that opens on its name ---------- */
  var spin = 0, open = 0.3, level = 0, eyeColor = "#ffffff";
  var APERTURE = { locked: 0.08, idle: 0.75, listening: 1, thinking: 0.12, speaking: 0.88 };
  var SPEED = { locked: 0.02, idle: 0.07, listening: 0.05, thinking: 0.9, speaking: 0.2 };
  var TAU = Math.PI * 2;

  function fit(cv) {
    var w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return null;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    var c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c: c, w: w, h: h };
  }
  function gear(c, r, depth, teeth, turn) {
    var step = TAU / teeth;
    c.beginPath();
    for (var i = 0; i < teeth; i++) {
      var a = turn + i * step;
      c.arc(0, 0, r, a, a + step * 0.5);
      c.arc(0, 0, r + depth, a + step * 0.58, a + step * 0.92);
    }
    c.closePath();
  }
  function plate(c, r1, r2, a1, a2, fill) {
    c.beginPath(); c.arc(0, 0, r2, a1, a2); c.arc(0, 0, r1, a2, a1, true); c.closePath();
    c.fillStyle = fill; c.fill();
  }
  function drawCore(dt) {
    var f = fit($("core"));
    if (!f) return;
    var c = f.c, i, a;
    var ease = dt ? 1 - Math.exp(-dt * 5) : 1;
    open += (APERTURE[state] - open) * ease;
    level += ((state === "speaking" ? 1 : 0) - level) * ease;
    if (!held) spin += dt * SPEED[state];
    var k = Math.min(f.w, f.h) / 330;
    c.translate(f.w / 2, f.h / 2); c.scale(k, k);

    // Outer ticks swell while it speaks.
    c.strokeStyle = "#aeb6bc"; c.lineWidth = 1.6; c.beginPath();
    for (i = 0; i < 96; i++) {
      a = i / 96 * TAU;
      var wave = Math.sin(i * 0.9 + spin * 26) * Math.sin(i * 0.37 - spin * 17);
      var len = (i % 8 ? 4 : 9) + level * 10 * Math.abs(wave);
      c.moveTo(Math.cos(a) * 144, Math.sin(a) * 144);
      c.lineTo(Math.cos(a) * (144 + len), Math.sin(a) * (144 + len));
    }
    c.stroke();

    // Seven unequal steel plates.
    var cuts = [0, 0.16, 0.23, 0.42, 0.55, 0.62, 0.84, 1], tones = ["#e9edef", "#4d5459", "#878f95", "#383e42", "#d3d9dc", "#5d656b", "#9da5ab"];
    for (i = 0; i < 7; i++) plate(c, 126, 138, -spin * 0.6 + cuts[i] * TAU + 0.03, -spin * 0.6 + cuts[i + 1] * TAU - 0.03, tones[i]);

    var body = c.createLinearGradient(-110, -110, 110, 110);
    body.addColorStop(0, "#5a6167"); body.addColorStop(0.5, "#2b2f33"); body.addColorStop(1, "#454b50");
    gear(c, 111, 8, 40, spin); c.fillStyle = body; c.fill();
    c.strokeStyle = "#c9cfd3"; c.lineWidth = 1.2; c.stroke();

    // Iris: overlapping blades, each edge running from the housing to the opening.
    var R = 102, n = 9, r = 16 + open * 60, twist = 1.35 - open * 0.75, pts = [], rim = [];
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = "#0c0d0e"; c.fill();
    for (i = 0; i < n; i++) {
      a = i / n * TAU + spin * 0.3;
      rim.push([Math.cos(a) * R, Math.sin(a) * R, a]);
      pts.push([Math.cos(a + twist) * r, Math.sin(a + twist) * r]);
    }
    for (i = 0; i < n; i++) {
      var m = (i + 1) % n, light = Math.round(62 + 34 * Math.cos(rim[i][2] + 2.2));
      c.beginPath();
      c.moveTo(rim[i][0], rim[i][1]);
      c.arc(0, 0, R, rim[i][2], rim[i][2] + TAU / n);
      c.lineTo(pts[m][0], pts[m][1]); c.lineTo(pts[i][0], pts[i][1]);
      c.closePath();
      c.fillStyle = "rgb(" + light + "," + (light + 4) + "," + (light + 8) + ")"; c.fill();
      c.strokeStyle = "#aab2b8"; c.lineWidth = 1; c.stroke();
    }

    // Behind the blades: the eye, and the name once the iris is wide enough.
    var named = Math.max(0, Math.min(1, (open - 0.45) / 0.25));
    c.save();
    c.shadowColor = eyeColor; c.shadowBlur = 22 * k;
    c.fillStyle = eyeColor;
    c.beginPath(); c.arc(0, -24 * named, 7 - named * 1.5, 0, TAU); c.fill();
    c.restore();
    if (named > 0) {
      c.globalAlpha = named; c.fillStyle = "#f6f8f9";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "600 31px Bahnschrift, 'DIN Alternate', 'Avenir Next Condensed', system-ui, sans-serif";
      c.fillText("AXIOM", 0, 8);
      c.globalAlpha = 1;
    }
  }
  function drawWave() {
    var f = fit($("wave"));
    if (!f) return;
    var c = f.c, n = 57, gap = f.w / n, loud = state === "speaking" ? 1 : state === "listening" ? 0.6 : state === "thinking" ? 0.25 : 0.06;
    c.fillStyle = "#dfe4e7";
    for (var i = 0; i < n; i++) {
      var x = (i + 0.5) / n * 2 - 1, env = Math.pow(1 - x * x, 2);
      var s = Math.abs(Math.sin(i * 1.7 + waveT * 7) * Math.sin(i * 0.6 - waveT * 4));
      var h = 2 + env * s * loud * (f.h - 4);
      c.globalAlpha = 0.25 + env * 0.75;
      c.fillRect(i * gap + gap * 0.3, (f.h - h) / 2, Math.max(1, gap * 0.35), h);
    }
    c.globalAlpha = 1;
  }

  // Backdrop: looking down the throat of a turbine, centred on the core.
  function drawBackdrop() {
    var f = fit($("backdrop"));
    if (!f) return;
    var c = f.c, box = $("core").getBoundingClientRect();
    var x = box.width ? box.left + box.width / 2 : f.w / 2, y = box.height ? box.top + box.height / 2 : f.h * 0.4;
    var far = Math.hypot(f.w, f.h), i;
    c.translate(x, y);
    for (i = 0; i < 30; i++) {
      c.save(); c.rotate(i / 30 * TAU);
      var g = c.createLinearGradient(0, 0, 0, far * 0.12);
      g.addColorStop(0, i % 2 ? "#33383c" : "#2b2f33"); g.addColorStop(1, "#16181a");
      c.beginPath(); c.moveTo(90, 0);
      c.quadraticCurveTo(far * 0.35, far * 0.02, far, far * 0.3);
      c.lineTo(far, far * 0.52);
      c.quadraticCurveTo(far * 0.32, far * 0.09, 90, 18);
      c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = "#4b5257"; c.lineWidth = 1; c.stroke();
      c.restore();
    }
    var glow = c.createRadialGradient(0, 0, 40, 0, 0, far * 0.62);
    glow.addColorStop(0, "rgba(210,218,224,.20)"); glow.addColorStop(0.3, "rgba(24,26,28,.55)"); glow.addColorStop(1, "rgba(12,13,14,.94)");
    c.fillStyle = glow; c.fillRect(-x, -y, f.w, f.h);
  }

  var last = 0, waveT = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!calmMotion.matches) { waveT += dt; drawCore(dt); drawWave(); }
    requestAnimationFrame(frame);
  }
  function redraw() { drawCore(0); drawWave(); drawBackdrop(); }
  addEventListener("resize", redraw);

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
        if (a.pattern === "off") eyeColor = "#3a3f43";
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
  function caption(text, bad) { $("caption").textContent = text; $("caption").className = bad ? "error" : ""; }

  function say(cls, text) {
    if (cls === "error" || cls === "silent") caption(text, cls === "error");
    var d = make("div", cls, text, $("log")); toEnd(); return d; }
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
    if (r.searched) make("div", "moves", "Looked up: " + r.searched, d);
    (r.did || []).forEach(function (x) { make("div", "moves", x, d); });
    (r.remembered || []).forEach(function (f) { make("div", "sub", "Saved to memory: " + f, d); });
    $("thoughts").prepend(d);
    while ($("thoughts").children.length > 40) $("thoughts").lastChild.remove();
  }

  function showFacts(list) {
    $("facts").textContent = "";
    $("factCount").textContent = list.length + " of 60"; showGauges();
    if (!list.length) make("li", "note", "Nothing long-term yet. Tell it your name.", $("facts"));
    list.slice().reverse().forEach(function (f) {
      var li = make("li", "", "", $("facts"));
      make("span", "", f, li);
      var b = make("button", "small", "Forget", li);
      b.setAttribute("aria-label", "Forget: " + f);
      b.addEventListener("click", async function () {
        var mine = session;
        b.disabled = true;
        try {
          var m = await api("/memory/forget", "POST", { fact: f });
          if (mine === session) { facts = m.facts; showFacts(facts); }
        } catch (e) { b.disabled = false; if (mine === session) say("error", "Couldn't forget that: " + e.message); }
      });
    });
  }
  var facts = [], moments = 0;
  function showGauges() {
    [["Facts", facts.length, 60], ["Recent", moments, 16]].forEach(function (g) {
      var c = $("g" + g[0]), len = TAU * 32;
      c.style.strokeDasharray = len; c.style.strokeDashoffset = len * (1 - Math.min(1, g[1] / g[2]));
      $("t" + g[0]).textContent = g[1];
    });
  }

  function resetStats() { stats = { replies: 0, inTok: 0, outTok: 0, cost: 0, known: true, ms: 0, times: [], model: "" }; showStats(); }
  function showStats() {
    $("sReplies").textContent = stats.replies;
    $("sTime").textContent = stats.ms ? (stats.ms / 1000).toFixed(1) + " s" : "-";
    $("sTokens").textContent = stats.inTok.toLocaleString() + " / " + stats.outTok.toLocaleString();
    $("sCost").textContent = stats.known ? "$" + stats.cost.toFixed(4) : "unknown price";
    $("sModel").textContent = stats.model ? stats.model.replace("claude-", "") : "-";
    var top = Math.max.apply(null, stats.times.concat(1)), many = stats.times.length;
    $("spark").style.display = many > 1 ? "" : "none";
    $("spark").firstChild.setAttribute("d", many > 1 ? "M" + stats.times.map(function (t, i) {
      return (i / (many - 1) * 100).toFixed(1) + " " + (32 - t / top * 29).toFixed(1);
    }).join("L") : "");
  }
  function count(r, ms) {
    stats.replies++; stats.ms = ms; stats.times = stats.times.concat(ms).slice(-20);
    (r.calls || []).forEach(function (c) {
      var u = c.usage || {}, p = PRICES[c.model];
      var plain = u.input_tokens || 0, wrote = u.cache_creation_input_tokens || 0, read = u.cache_read_input_tokens || 0, out = u.output_tokens || 0;
      stats.model = c.model || "";
      stats.inTok += plain + wrote + read; stats.outTok += out;
      if (p) stats.cost += (plain * p[0] + wrote * p[0] * 1.25 + read * p[2] + out * p[1]) / 1e6;
      else stats.known = false;
    });
    stats.cost += (r.searches || 0) * SEARCH_PRICE;
    showStats();
  }

  /* ---------- speaking ---------- */
  async function speak(text, mine, sources) {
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
    if (calmMotion.matches) { d.textContent = text; caption(text); }
    else for (var i = 2; mine === session; i += 2) {
      d.textContent = text.slice(0, i); caption(d.textContent);
      toEnd();
      if (i >= text.length) break;
      await sleep(30);
    }
    if (mine === session && (sources || []).length) {
      var from = make("div", "sources", "Sources", d);
      sources.forEach(function (x) {
        var url = safeUrl(x.url);
        if (!url) return;
        var a = make("a", "", x.title, from);
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      });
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

  function begin() {
    busy = true;
    clearTimeout(idleTimer);
    if (ear) ear.abort(); // so it doesn't hear itself
    $("send").disabled = $("mic").disabled = $("brief").disabled = true;
  }
  function finish(mine) {
    busy = false;
    deskFree();
    $("send").disabled = $("mic").disabled = $("brief").disabled = false;
    if (mine === session) { setState("idle"); scheduleIdle(); }
    earOn();
  }

  async function think(kind, text) {
    if (busy) return;
    var mine = session, began = performance.now();
    begin();
    setState("thinking");
    if (kind === "heard" && project) await save(); // so a late save can't land on top of its changes
    try {
      var r = await api("/think", "POST", { event: { type: kind, text: text }, body: { estop: held, weather: weatherLine(), now: String(new Date()) }, project: kind === "heard" ? deskNow() : undefined });
      if (mine === session) {
        count(r, performance.now() - began);
        setMood(r.mood);
        if (kind !== "idle" || r.say) moments = Math.min(16, moments + 1);
        showGauges();
        addThought(r);
        if ((r.remembered || []).length) { facts = facts.concat(r.remembered).slice(-60); showFacts(facts); }
        if (r.tasks) showTasks(r.tasks);
        if (r.panel) setView(r.panel);
        await deskReply(r);
        if (!held) perform(r.actions || []);
        if (r.say) await speak(r.say, mine, r.sources);
        else if (r.failed) say("error", "No answer (" + r.failed + ").");
        else if (kind !== "idle") say("silent", (r.did || []).length ? "Done." : "It stays silent.");
      }
    } catch (e) {
      if (mine === session) {
        if (e.status === 401) lock("That token no longer works.");
        else say("error", "No reply: " + e.message);
      }
    }
    finish(mine);
  }

  /* ---------- lock and unlock ---------- */
  function wake(m) {
    sessionStorage.setItem(KEY, token);
    document.body.classList.remove("locked");
    $("login").hidden = true;
    loadWeather();
    resetStats();
    reminded = {};
    showTasks(m.tasks);
    facts = m.facts || [];
    showFacts(facts);
    make("div", "note", "Its thoughts appear here after each reply.", $("thoughts"));
    (m.recent || []).forEach(function (r) {
      var lead = "Someone said to you: ", heard = r.kind ? r.kind === "heard" && r.text
        : r.event.indexOf(lead) === 0 && r.event.slice(lead.length + 1, -1);
      if (heard) sayYou(heard, true);
      if (r.said) say("ai past", r.said);
    });
    moments = (m.recent || []).length;
    showGauges();
    if ((m.recent || []).length) say("note", "Earlier conversation above.");
    setMood(m.mood);
    setState("idle");
    drawBody();
    redraw();
    toEnd();
    $("message").focus();
  }
  function lock(message) {
    session++; run++;
    token = "";
    sessionStorage.removeItem(KEY);
    clearTimeout(idleTimer); clearTimeout(relaxTimer); clearTimeout(weatherTimer);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (rec) rec.abort();
    closeProject();
    pressed("auto", false); pressed("ears", false); setHold(false);
    if (ear) ear.abort();
    awakeUntil = 0; tasks = [];
    ["log", "thoughts", "facts", "taskList", "announce", "caption"].forEach(function (id) { $(id).textContent = ""; });
    document.body.classList.add("locked");
    setView("home");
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
    $("hold").lastChild.textContent = on ? "Release" : "Hold still";
    if (on) { run++; clearTimeout(relaxTimer); }
    show();
  }
  function setView(v) {
    document.body.dataset.view = v;
    document.querySelectorAll(".panel").forEach(function (p) { p.classList.toggle("open", p.id === v); });
    document.querySelectorAll("#rail button").forEach(function (b) {
      b.setAttribute("aria-current", String(b.dataset.view === v));
    });
    redraw(); toEnd();
    if (v === "projects" && !project && token) listAll();
  }
  $("rail").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) setView(b.dataset.view);
  });
  document.querySelectorAll(".close").forEach(function (b) { b.addEventListener("click", function () { setView("home"); }); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && token && !$("linkBox").open) setView("home");
  });

  /* ---------- shortcuts, kept in this browser ---------- */
  var LINKS = "axiom_links", links;
  try { links = JSON.parse(localStorage.getItem(LINKS)); } catch (e) { links = null; }
  if (!Array.isArray(links)) links = [
    { name: "Code", url: "https://github.com/gamecutts-sketch/ULTRON" },
    { name: "Cloudflare", url: "https://dash.cloudflare.com" },
    { name: "Claude Console", url: "https://platform.claude.com" }
  ];
  function safeUrl(s) {
    try { var u = new URL(s); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; } catch (e) { return ""; }
  }
  function showLinks() {
    $("links").textContent = ""; $("linkList").textContent = "";
    links.forEach(function (l, i) {
      var url = safeUrl(l.url);
      if (!url) return;
      var a = make("a", "", "", $("links"));
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      make("span", "tile", l.name.charAt(0).toUpperCase(), a).setAttribute("aria-hidden", "true");
      make("span", "", l.name, a);
      var li = make("li", "", "", $("linkList"));
      make("span", "", l.name, li);
      var b = make("button", "small", "Remove", li);
      b.type = "button"; b.setAttribute("aria-label", "Remove " + l.name);
      b.addEventListener("click", function () { links.splice(i, 1); saveLinks(); });
    });
    var add = make("button", "", "", $("links"));
    make("span", "tile", "+", add).setAttribute("aria-hidden", "true");
    make("span", "", "Edit", add);
    add.setAttribute("aria-label", "Edit shortcuts");
    add.addEventListener("click", function () { $("linkBox").showModal(); });
  }
  function saveLinks() { localStorage.setItem(LINKS, JSON.stringify(links)); showLinks(); }
  $("linkForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var url = safeUrl($("linkUrl").value.trim()), name = $("linkName").value.trim();
    $("linkError").textContent = url && name ? "" : "Enter a name and an address starting with https://";
    if (!url || !name) return;
    links.push({ name: name, url: url });
    $("linkForm").reset();
    saveLinks();
  });
  $("closeLinks").addEventListener("click", function () { $("linkBox").close(); });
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
  $("lock").addEventListener("click", async function () {
    if (await save() || confirm("Your last changes aren't saved. Lock anyway and lose them?")) lock("");
  });

  /* ---------- install as an app ---------- */
  var installer = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    installer = e;
    $("install").hidden = false;
  });
  window.addEventListener("appinstalled", function () { $("install").hidden = true; });
  $("install").addEventListener("click", function () {
    if (!installer) return;
    installer.prompt();
    installer = null; // the browser allows each prompt once
    $("install").hidden = true;
  });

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
    if (!confirm("Erase every memory, task and the saved conversation? This can't be undone.")) return;
    var mine = session;
    try {
      await api("/memory", "DELETE");
      if (mine !== session) return;
      facts = []; moments = 0; showFacts(facts); showTasks([]);
      $("log").textContent = "";
      say("note", "Everything it remembered has been erased.");
    } catch (e) { if (mine === session) say("error", "Couldn't erase: " + e.message); }
  });

  /* ---------- weather, straight from Open-Meteo ---------- */
  var PLACE = "axiom_place", UNITS = "axiom_units", place = null, weather = null, weatherTimer = 0, weatherTurn = 0;
  try { place = JSON.parse(localStorage.getItem(PLACE)); } catch (e) { place = null; }
  if (!place || typeof place.lat !== "number" || typeof place.lon !== "number") place = null;
  var metric = localStorage.getItem(UNITS) ? localStorage.getItem(UNITS) === "C" : navigator.language !== "en-US";
  var CLOUD = "M7 18h10a4 4 0 000-8 6 6 0 00-11.5 1.5A3.5 3.5 0 007 18z", HIGH = "M7 14h10a3.5 3.5 0 000-7 5.5 5.5 0 00-10.5 1.5A3 3 0 007 14z";
  var SKY = {
    sun: "M12 8a4 4 0 100 8 4 4 0 000-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    moon: "M19 14.5A8 8 0 119.5 5a6.5 6.5 0 009.5 9.5z", cloud: CLOUD,
    fog: HIGH + "M4 18h16M7 21h10", rain: HIGH + "M8 17l-1 4M12 17l-1 4M16 17l-1 4",
    snow: HIGH + "M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01", storm: HIGH + "M13 15l-3 4h4l-3 4"
  };
  // WMO weather codes.
  function sky(code, night) {
    if (code === 0) return ["Clear", night ? "moon" : "sun"];
    if (code === 1) return ["Mostly clear", night ? "moon" : "sun"];
    if (code === 2) return ["Partly cloudy", "cloud"];
    if (code === 3) return ["Overcast", "cloud"];
    if (code === 45 || code === 48) return ["Fog", "fog"];
    if (code >= 51 && code <= 57) return ["Drizzle", "rain"];
    if (code >= 61 && code <= 67) return ["Rain", "rain"];
    if (code >= 71 && code <= 77) return ["Snow", "snow"];
    if (code >= 80 && code <= 82) return ["Rain showers", "rain"];
    if (code === 85 || code === 86) return ["Snow showers", "snow"];
    if (code >= 95) return ["Thunderstorm", "storm"];
    return ["Unknown", "cloud"];
  }
  function skyIcon(name, parent) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "icon"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", SKY[name]); s.appendChild(p); parent.appendChild(s);
  }
  function editPlace(on) {
    $("placeForm").hidden = !on; $("weatherNow").hidden = on || !weather;
    $("placeEdit").hidden = on || !place;
    $("placeCancel").hidden = !place;
    $("matches").textContent = "";
  }
  function weatherNote(text) { $("weatherNote").textContent = text; }
  async function outside(url) {
    var res = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });
    if (!res.ok) throw new Error("the weather service returned error " + res.status);
    return res.json();
  }
  async function loadWeather() {
    clearTimeout(weatherTimer);
    if (!place || !token) return;
    var turn = ++weatherTurn, inMetric = metric;
    try {
      var d = await outside("https://api.open-meteo.com/v1/forecast?latitude=" + place.lat.toFixed(2) + "&longitude=" + place.lon.toFixed(2)
        + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day"
        + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5"
        + (inMetric ? "" : "&temperature_unit=fahrenheit&wind_speed_unit=mph"));
      if (turn !== weatherTurn || !token) return;
      weather = d; weather.metric = inMetric;
      weatherNote("");
      showWeather();
    } catch (e) {
      if (turn !== weatherTurn) return;
      weatherNote((weather ? "Showing older weather. " : "") + "Couldn't update: " + e.message);
    }
    weatherTimer = setTimeout(loadWeather, 900000);
  }
  function showWeather() {
    var now = weather.current, s = sky(now.weather_code, !now.is_day), day = weather.daily;
    $("skyIcon").textContent = ""; skyIcon(s[1], $("skyIcon"));
    $("temp").textContent = Math.round(now.temperature_2m) + "°";
    $("units").textContent = weather.metric ? "C" : "F";
    $("units").setAttribute("aria-label", "Switch to " + (weather.metric ? "Fahrenheit" : "Celsius"));
    $("sky").textContent = s[0];
    $("placeName").textContent = place.name;
    $("feels").textContent = "Feels " + Math.round(now.apparent_temperature) + "°, wind " + Math.round(now.wind_speed_10m)
      + (weather.metric ? " km/h" : " mph") + ", humidity " + Math.round(now.relative_humidity_2m) + "%";
    $("days").textContent = "";
    for (var i = 1; i < day.time.length; i++) {
      var box = make("div", "", "", $("days")), w = sky(day.weather_code[i], false);
      make("span", "sub", new Date(day.time[i] + "T12:00").toLocaleDateString([], { weekday: "short" }), box);
      skyIcon(w[1], box);
      make("span", "sr", w[0], box);
      make("span", "", Math.round(day.temperature_2m_max[i]) + "° / " + Math.round(day.temperature_2m_min[i]) + "°", box);
    }
    editPlace(false);
  }
  // One line for the AI, sent along with each message.
  function weatherLine() {
    if (!weather || !place) return undefined;
    var n = weather.current, u = weather.metric ? " C" : " F";
    return place.name + ": " + sky(n.weather_code, !n.is_day)[0].toLowerCase() + ", " + Math.round(n.temperature_2m) + u
      + ". Tomorrow: " + sky(weather.daily.weather_code[1], false)[0].toLowerCase() + ", high " + Math.round(weather.daily.temperature_2m_max[1]) + u + ".";
  }
  function choosePlace(r) {
    place = { name: r.name, lat: r.latitude, lon: r.longitude };
    localStorage.setItem(PLACE, JSON.stringify(place));
    weather = null; $("city").value = "";
    editPlace(false);
    weatherNote("Loading weather...");
    loadWeather();
  }
  $("placeForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var name = $("city").value.trim();
    if (!name) return;
    $("matches").textContent = ""; weatherNote("Searching...");
    try {
      var found = (await outside("https://geocoding-api.open-meteo.com/v1/search?count=4&format=json&language=en&name=" + encodeURIComponent(name))).results || [];
      weatherNote(found.length ? "" : "No place found. Try just the city name.");
      if (found.length === 1) return choosePlace(found[0]);
      found.forEach(function (r) {
        var b = make("button", "small", [r.name, r.admin1, r.country_code].filter(Boolean).join(", "), $("matches"));
        b.type = "button";
        b.addEventListener("click", function () { choosePlace(r); });
      });
    } catch (err) { weatherNote("Couldn't search: " + err.message); }
  });
  $("placeEdit").addEventListener("click", function () { weatherNote(""); editPlace(true); $("city").focus(); });
  $("placeCancel").addEventListener("click", function () { weatherNote(""); editPlace(false); if (!weather) loadWeather(); });
  $("units").addEventListener("click", function () {
    metric = !weather.metric;
    localStorage.setItem(UNITS, metric ? "C" : "F");
    loadWeather();
  });
  editPlace(!place);

  /* ---------- microphone ---------- */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  if (Rec) {
    $("mic").hidden = false;
    $("mic").addEventListener("click", function () {
      if (rec) { rec.stop(); return; }
      if (busy) return;
      rec = new Rec();
      if (ear) ear.abort();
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
        $("mic").classList.remove("on"); $("mic").setAttribute("aria-label", "Speak");
        if (state !== "listening") return;
        setState("idle");
        send();
        earOn();
      };
      $("mic").classList.add("on"); $("mic").setAttribute("aria-label", "Stop listening");
      setState("listening");
      rec.start();
    });
  }

  /* ---------- tasks and reminders ---------- */
  var tasks = [], reminded = {};
  function late(t) { return !t.done && t.due && Date.parse(t.due) <= Date.now(); }
  function dueText(t) {
    var d = new Date(t.due), today = d.toDateString() === new Date().toDateString();
    return (today ? "Today" : d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }))
      + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  function showTasks(list) {
    tasks = list || [];
    var left = tasks.filter(function (t) { return !t.done; }).length;
    $("taskCount").textContent = left ? left + " to do" : "All clear";
    $("taskList").textContent = "";
    if (!tasks.length) make("li", "note", "Nothing yet. Add one below, or tell AXIOM to remind you.", $("taskList"));
    tasks.slice().sort(function (a, b) {
      return a.done - b.done || (Date.parse(a.due) || 9e15) - (Date.parse(b.due) || 9e15);
    }).forEach(function (t) {
      var li = make("li", "", "", $("taskList")), label = make("label", "", "", li), box = make("input", "", "", label);
      box.type = "checkbox"; box.checked = t.done;
      var words = make("div", t.done ? "done" : "", t.text, label);
      if (t.due) make("div", late(t) ? "sub late" : "sub", dueText(t), words);
      box.addEventListener("change", function () { editTask({ op: box.checked ? "done" : "undo", id: t.id }); });
      var b = make("button", "small", "Remove", li);
      b.setAttribute("aria-label", "Remove: " + t.text);
      b.addEventListener("click", function () { b.disabled = true; editTask({ op: "remove", id: t.id }); });
    });
  }
  async function editTask(change) {
    var mine = session;
    try {
      var r = await api("/tasks", "POST", change);
      if (mine === session) showTasks(r.tasks);
      return true;
    } catch (e) {
      if (mine === session) { showTasks(tasks); say("error", "Couldn't change the task: " + e.message); }
    }
  }
  $("taskForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var text = $("taskText").value.trim(), due = $("taskDue").value;
    if (text && await editTask({ op: "add", text: text, due: due ? new Date(due).toISOString() : "" })) $("taskForm").reset();
  });
  // Reminders are spoken here, without a Claude request, while the page is open.
  async function remind() {
    if (!token || busy || state !== "idle") return;
    var due = tasks.filter(function (t) { return late(t) && !reminded[t.id]; });
    if (!due.length) return;
    due.forEach(function (t) { reminded[t.id] = true; });
    showTasks(tasks);
    var mine = session;
    begin();
    await speak("Reminder: " + due.map(function (t) { return t.text; }).join(". Also: ") + ".", mine);
    finish(mine);
  }
  setInterval(remind, 5000);

  /* ---------- hands-free: listens for its name ---------- */
  var ear = null, awakeUntil = 0;
  var NAMES = ["axiom", "axioms", "axium", "axion", "oxiom"];
  function earOn() {
    if (!Rec || !token || !pressed("ears") || ear || rec || busy) return;
    var mine = new Rec();
    ear = mine;
    mine.lang = navigator.language || "en-US";
    mine.continuous = true;
    mine.onresult = function (e) {
      for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) hear(e.results[i][0].transcript.trim());
    };
    mine.onerror = function (e) {
      if (e.error !== "not-allowed" && e.error !== "service-not-allowed" && e.error !== "audio-capture") return;
      pressed("ears", false);
      say("error", "Hands-free needs the microphone. Allow it for this site and try again.");
    };
    mine.onend = function () { if (ear === mine) ear = null; setTimeout(earOn, 500); };
    try { mine.start(); } catch (e) { ear = null; }
  }
  function hear(text) {
    if (busy || !text || !pressed("ears")) return;
    var list = text.split(" "), at = list.findIndex(function (w) { return NAMES.indexOf(w.toLowerCase().replace(/[^a-z]/g, "")) >= 0; });
    var order = at >= 0 ? list.slice(at + 1).join(" ") : Date.now() < awakeUntil ? text : "";
    if (at < 0 && !order) return;
    if (!order) {
      awakeUntil = Date.now() + 8000;
      setState("listening"); caption("I'm listening.");
      setTimeout(function () {
        if (state === "listening" && !rec && !busy && Date.now() >= awakeUntil) { setState("idle"); caption(""); }
      }, 8100);
      return;
    }
    awakeUntil = 0;
    var plain = order.toLowerCase().replace(/[^a-z ]/g, "").trim();
    if (plain === "freeze" || plain === "hold still") { setHold(true); setState("idle"); caption("Holding still."); return; }
    sayYou(order);
    think("heard", order);
  }
  if (Rec) {
    $("ears").hidden = false;
    $("ears").addEventListener("click", function () {
      var on = !pressed("ears");
      pressed("ears", on);
      if (on) { pressed("voice", true); caption("Say AXIOM, then what you want."); earOn(); }
      else if (ear) ear.abort();
    });
  }
  $("brief").addEventListener("click", function () {
    if (busy) return;
    sayYou("Give me my briefing.");
    think("heard", "Give me my briefing.");
  });

${WORK_JS}
  showLinks(); resetStats(); drawBody(); show(); redraw();
  requestAnimationFrame(frame);
  if (token) unlock(); else $("token").focus();
})();
</script>
</body>
</html>`;
