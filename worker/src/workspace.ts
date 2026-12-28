// The Projects view of the dashboard: styles, markup and script. page.ts drops
// these into the page, so the script shares its helpers ($, make, api, say...).
// No backticks or dollar-brace inside. Backslashes are fine (String.raw).

export const WORK_CSS = String.raw`
  /* projects */
  #projects { --cut: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 26px 100%, 0 calc(100% - 26px)); }
  #projects:not(.open) { display: none; }
  #projects.open { left: 456px; right: 16px; padding: 18px 22px; }
  #projects .head { justify-content: flex-start; } #projects .head h2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #projects .head .close { margin-left: auto; margin-right: 14px; }
  select, textarea { font: inherit; color: inherit; background: var(--raise); border: 1px solid var(--line); border-radius: 3px; }
  select { padding: 6px 8px; }
  #projHome { display: flex; flex-direction: column; flex: 1; min-height: 0; gap: 12px; }
  #projForm { display: flex; gap: 8px; max-width: 520px; } #projForm input { flex: 1; min-width: 0; }
  #projList { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; align-content: start; }
  #projList button { text-align: left; padding: 14px 16px; overflow-wrap: anywhere; }
  #projList b { font: 600 17px/1.3 var(--display); display: block; }
  #space { flex: 1; min-height: 0; display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 16px; }
  #shelf { display: flex; flex-direction: column; min-height: 0; gap: 8px; }
  #fileList { list-style: none; margin: 0; padding: 0; }
  #fileList button { width: 100%; text-align: left; background: none; border: 0; border-left: 2px solid transparent; border-radius: 0; padding: 5px 9px; color: var(--muted); overflow-wrap: anywhere; }
  #fileList button:hover { color: var(--bright); }
  #fileList button[aria-current=true] { color: var(--bright); border-color: var(--bright); background: var(--raise); }
  #newFile { display: grid; gap: 6px; } #newFile input, #newFile select { min-width: 0; width: 100%; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  #desk { display: flex; flex-direction: column; min-width: 0; min-height: 0; gap: 8px; }
  #tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  #tools b { font-weight: 600; overflow-wrap: anywhere; } #fileNote { margin-right: auto; }
  #runIt { background: var(--text); border-color: var(--text); color: #15171a; font-weight: 600; }
  #bench { flex: 1; min-height: 0; display: grid; gap: 8px; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
  #editor { width: 100%; height: 100%; resize: none; padding: 12px 14px; background: #17191b; font: 13.5px/1.55 Consolas, "Cascadia Mono", ui-monospace, monospace; tab-size: 4; }
  #editor.prose { font: 15.5px/1.65 system-ui, "Segoe UI", sans-serif; }
  #editor:read-only { opacity: .65; }
  #stage { min-height: 0; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; background: #15171a; }
  #stage iframe { width: 100%; height: 100%; border: 0; display: block; }
  #reader { overflow-y: auto; padding: 4px 18px; background: #17191b; border: 1px solid var(--line); border-radius: 3px; font-size: 15.5px; line-height: 1.65; overflow-wrap: anywhere; }
  #reader h3, #reader h4, #reader h5 { font-family: var(--display); line-height: 1.25; margin: 1.1em 0 .4em; }
  #reader h3 { font-size: 25px; } #reader h4 { font-size: 20px; } #reader h5 { font-size: 17px; }
  #reader pre, #reader code { font: 13px/1.5 Consolas, ui-monospace, monospace; background: var(--raise); border-radius: 3px; }
  #reader pre { padding: 10px 12px; overflow-x: auto; } #reader code { padding: 1px 5px; } #reader pre code { padding: 0; }
  #reader blockquote { margin: 0; padding-left: 12px; border-left: 2px solid var(--edge); color: var(--muted); }
  #output { margin: 0; height: 128px; overflow-y: auto; padding: 8px 12px; background: #101214; border: 1px solid var(--line); border-radius: 3px; font: 12.5px/1.5 Consolas, ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
  #deskEmpty { margin: auto; text-align: center; max-width: 380px; }
  @media (min-width: 1101px) { body[data-view=projects] .deck > .col:last-of-type { visibility: hidden; } }
  @media (max-width: 1100px) { #projects.open { max-width: none; inset: auto; } }
  @media (max-width: 760px) {
    #space { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); gap: 10px; }
    #fileList { max-height: 90px; } #newFile { grid-template-columns: 1fr 1fr auto; }
    #bench { grid-auto-flow: row; grid-auto-rows: minmax(0, 1fr); } #output { height: 84px; }
  }
`;

export const WORK_HTML = String.raw`
  <section class="panel" id="projects">
    <div class="head">
      <button class="small" id="projBack" hidden>All projects</button>
      <h2 id="projTitle">Projects</h2>
      <button class="small" id="projRename" hidden>Rename</button>
      <button class="small" id="projDelete" hidden>Delete</button>
      <button class="small close">Close</button>
    </div>
    <div id="projHome">
      <form id="projForm"><input id="projName" aria-label="Project name" placeholder="Name a new project" maxlength="80" autocomplete="off" required><button>Create</button></form>
      <div id="projList" class="scroll"></div>
    </div>
    <div id="space" hidden>
      <div id="shelf">
        <ul id="fileList" class="scroll"></ul>
        <form id="newFile">
          <select id="newKind" aria-label="Kind of file">
            <option value="md">Document</option><option value="py">Python code</option><option value="js">JavaScript code</option>
            <option value="sim">Simulation</option><option value="html">Web page</option><option value="txt">Plain text</option>
          </select>
          <input id="newName" aria-label="File name" placeholder="File name" maxlength="70" autocomplete="off" required>
          <button>New file</button>
        </form>
        <button id="upload" title="3D models, images, code or any file up to 20 MB">Add from computer</button>
        <input type="file" id="picker" multiple hidden>
      </div>
      <div id="desk">
        <div id="tools" hidden>
          <b id="fileName"></b><span class="sub" id="fileNote" role="status"></span>
          <button id="runIt">Run</button>
          <button class="small" id="readIt" aria-pressed="false">Preview</button>
          <button class="small" id="swapIt" title="Switches between this version and the one before AXIOM's last change">Other version</button>
          <button class="small" id="saveAs">Download</button>
          <button class="small" id="renameIt">Rename</button>
          <button class="small" id="deleteIt">Delete</button>
        </div>
        <div id="bench" hidden>
          <textarea id="editor" aria-label="File contents" spellcheck="false"></textarea>
          <div id="reader" hidden></div>
          <div id="stage" hidden></div>
        </div>
        <pre id="output" hidden aria-label="Output" tabindex="0"></pre>
        <p id="deskEmpty" class="note">Make a file, add one from your computer, or ask AXIOM to write one. You can also drop files here.</p>
      </div>
    </div>
  </section>
`;

export const WORK_JS = String.raw`
  /* ---------- projects ---------- */
  var project = null, file = null, dirty = false, saving = Promise.resolve(true), saveTimer = 0;
  var texts = {}, olds = {}; // this visit's copies: storage can lag a minute behind
  var output = "", runner = null, running = false;
  var MODELS = ["stl", "step", "stp", "iges", "igs", "obj", "3mf", "glb", "gltf", "ply"];
  var PICTURES = ["png", "jpg", "jpeg", "gif", "webp", "svg"];
  var WORDS = ["md", "txt", "js", "mjs", "html", "htm", "py", "css", "json", "csv", "ino", "c", "h", "cpp", "hpp", "scad", "yaml", "yml", "toml", "xml", "log", "ts", "gcode", "sh"];
  function ext(name) { var i = name.lastIndexOf("."); return i > 0 ? name.slice(i + 1).toLowerCase() : ""; }
  function kind(f) {
    var e = ext(f.name);
    return MODELS.indexOf(e) >= 0 ? "model" : PICTURES.indexOf(e) >= 0 ? "image" : WORDS.indexOf(e) >= 0 ? "text" : "other";
  }
  function runKind(f) { var e = ext(f.name); return e === "py" ? "py" : e === "js" || e === "mjs" ? "js" : e === "html" || e === "htm" ? "html" : ""; }
  function where(f) { return "/projects/" + project.id + "/files" + (f ? "/" + f.id : ""); }
  function fileNote(text) { $("fileNote").textContent = text; }

  async function raw(method, path, data) {
    var res = await fetch(path, { method: method, headers: { authorization: "Bearer " + token, "content-type": "application/octet-stream" }, body: data });
    if (res.ok) return res;
    var err = new Error((await res.json().catch(function () { return {}; })).error || "the Worker returned error " + res.status);
    err.status = res.status;
    throw err;
  }
  /* Runs one project action; shows the problem if it fails. */
  async function attempt(what, job) {
    var mine = session;
    try { var r = await job(); return mine === session ? r || true : false; }
    catch (e) {
      if (mine !== session) return false;
      if (e.status === 401) lock("That token no longer works.");
      else { say("error", "Couldn't " + what + ": " + e.message); fileNote("Couldn't " + what + ": " + e.message); }
      return false;
    }
  }

  /* --- saving --- */
  function save() {
    clearTimeout(saveTimer);
    if (!file || !dirty) return saving;
    var f = file, path = where(f), text = $("editor").value;
    dirty = false; texts[f.id] = text;
    fileNote("Saving");
    saving = saving.then(function () { return raw("PUT", path, text); }).then(function () {
      if (file === f && !dirty) fileNote("Saved");
      return true;
    }, function (e) {
      if (file === f && token) {
        dirty = true; fileNote("Not saved: " + e.message);
        clearTimeout(saveTimer); saveTimer = setTimeout(save, 15000);
      }
      return false;
    });
    return saving;
  }
  $("editor").addEventListener("input", function () {
    dirty = true; fileNote("Unsaved changes");
    clearTimeout(saveTimer); saveTimer = setTimeout(save, 4000);
  });
  $("editor").addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.stopPropagation(); this.blur(); return; } // then Tab moves on as usual
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && file && runKind(file)) { e.preventDefault(); start(); return; }
    if (e.key !== "Tab" || e.shiftKey || this.readOnly || this.classList.contains("prose")) return;
    e.preventDefault();
    this.setRangeText("    ", this.selectionStart, this.selectionEnd, "end");
    this.dispatchEvent(new Event("input"));
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(); });
  addEventListener("beforeunload", function (e) { if (dirty) { save(); e.preventDefault(); } });

  /* --- the list of projects --- */
  function top(on) {
    ["projBack", "projRename", "projDelete", "space"].forEach(function (id) { $(id).hidden = !on; });
    $("projHome").hidden = on;
    $("projTitle").textContent = on ? project.name : "Projects";
    $("message").placeholder = on ? "Ask AXIOM about " + project.name : "Talk to AXIOM";
  }
  function closeProject() {
    stop(); clearTimeout(saveTimer);
    project = file = null; dirty = false; texts = {}; olds = {}; output = "";
    $("editor").value = ""; $("editor").readOnly = false;
    ["fileList", "reader", "output", "projList"].forEach(function (id) { $(id).textContent = ""; });
    showFile(); top(false);
  }
  async function listAll() {
    var r = await attempt("load your projects", function () { return api("/projects"); });
    if (!r || project) return;
    $("projList").textContent = "";
    if (!r.projects.length) make("p", "note", "No projects yet. Name one above, or tell AXIOM to start one.", $("projList"));
    r.projects.forEach(function (p) {
      var b = make("button", "", "", $("projList"));
      make("b", "", p.name, b);
      make("span", "sub", "Started " + new Date(p.created).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }), b);
      b.addEventListener("click", function () { openProject(p.id); });
    });
  }
  function enter(p) { closeProject(); project = p; top(true); showFiles(); }
  async function openProject(id) {
    var p = await attempt("open that project", function () { return api("/projects/" + id); });
    if (p) { enter(p); if (p.files.length) openFile(p.files[0]); }
  }
  $("projForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var name = $("projName").value.trim();
    var p = name && await attempt("create the project", function () { return api("/projects", "POST", { name: name }); });
    if (p) { $("projForm").reset(); enter(p); }
  });
  $("projBack").addEventListener("click", async function () { if (await save()) { closeProject(); listAll(); } });
  $("projRename").addEventListener("click", async function () {
    var name = (prompt("Project name", project.name) || "").trim(), id = project.id;
    var p = name && await attempt("rename the project", function () { return api("/projects/" + id, "PATCH", { name: name }); });
    if (p && project && project.id === id) { project.name = p.name; top(true); }
  });
  $("projDelete").addEventListener("click", async function () {
    var id = project.id;
    if (!confirm("Delete " + project.name + " and all its files? This can't be undone.")) return;
    dirty = false;
    if (await attempt("delete the project", function () { return api("/projects/" + id, "DELETE"); })) { closeProject(); listAll(); }
  });

  /* --- files --- */
  function showFiles() {
    $("fileList").textContent = "";
    if (!project.files.length) make("li", "note", "No files yet.", $("fileList"));
    project.files.slice().sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); }).forEach(function (f) {
      var b = make("button", "", f.name, make("li", "", "", $("fileList")));
      b.setAttribute("aria-current", String(!!file && file.id === f.id));
      b.addEventListener("click", function () { openFile(f); });
    });
  }
  function showFile() {
    var k = file ? kind(file) : "", prose = !!file && ["md", "txt"].indexOf(ext(file.name)) >= 0;
    $("tools").hidden = $("bench").hidden = !file; $("deskEmpty").hidden = !!file;
    $("fileName").textContent = file ? file.name : "";
    $("editor").hidden = k !== "text"; $("editor").classList.toggle("prose", prose); $("editor").spellcheck = prose;
    $("runIt").hidden = !file || !runKind(file); $("runIt").textContent = running ? "Stop" : "Run";
    $("readIt").hidden = !file || ext(file.name) !== "md"; $("swapIt").hidden = k !== "text" || !file.prev;
    pressed("readIt", false); $("reader").hidden = true;
  }
  async function openFile(f, force) {
    if (file && file.id === f.id && !force) return;
    if (!force && !await save()) return; // stay here rather than lose the changes
    stop(); output = ""; $("output").textContent = ""; $("output").hidden = true;
    clearTimeout(saveTimer); dirty = false;
    file = f; showFile(); showFiles(); fileNote("");
    var k = kind(f), path = where(f);
    $("editor").value = "";
    if (k === "other") { $("bench").hidden = true; fileNote("No viewer for this kind of file. It is stored, and you can download it."); return; }
    if (k === "text" && texts[f.id] !== undefined) { $("editor").value = texts[f.id]; $("editor").readOnly = busy; return; }
    fileNote("Opening"); $("editor").readOnly = true;
    var data = await attempt("open that file", async function () { return (await raw("GET", path)).arrayBuffer(); });
    if (file !== f) return;
    if (!data) return; // stays read-only, so a failed load can't be saved over the file
    fileNote("");
    if (k === "text") { $("editor").value = texts[f.id] = new TextDecoder().decode(data); $("editor").readOnly = busy; }
    else launch({ kind: k, ext: ext(f.name), data: data });
  }
  async function addFile(name, data) {
    var id = project.id, path = where() + "?name=" + encodeURIComponent(name);
    var r = await attempt("add " + name, async function () { return (await raw("POST", path, data)).json(); });
    if (!r || !project || project.id !== id) return null;
    project = r.project; showFiles();
    return project.files.find(function (f) { return f.id === r.file.id; });
  }
  $("newFile").addEventListener("submit", async function (e) {
    e.preventDefault();
    var k = $("newKind").value, name = $("newName").value.trim(), end = k === "sim" ? "js" : k;
    if (!name) return;
    if (WORDS.indexOf(ext(name)) < 0) name += "." + end;
    var title = name.slice(0, name.lastIndexOf(".")), body = (STARTERS[k] || "").replace("TITLE", function () { return title; });
    var f = await addFile(name, body);
    if (!f) return;
    $("newName").value = ""; texts[f.id] = body;
    await openFile(f); $("editor").focus();
  });
  async function addAll(list) {
    if (!project) return;
    var last = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].size > 20 * 1024 * 1024) { say("error", list[i].name + " is over the 20 MB limit."); fileNote(list[i].name + " is over the 20 MB limit."); continue; }
      last = await addFile(list[i].name, list[i]) || last;
      if (!project) return;
    }
    if (last) openFile(last);
  }
  $("upload").addEventListener("click", function () { $("picker").click(); });
  $("picker").addEventListener("change", async function () { var list = Array.from(this.files); this.value = ""; addAll(list); });
  $("projects").addEventListener("dragover", function (e) { e.preventDefault(); });
  $("projects").addEventListener("drop", function (e) { if (e.dataTransfer.files.length) { e.preventDefault(); addAll(Array.from(e.dataTransfer.files)); } });

  $("saveAs").addEventListener("click", async function () {
    var f = file, path = where(f), text = kind(f) === "text" && !$("editor").readOnly ? $("editor").value : null;
    var data = text !== null ? text : await attempt("download it", async function () { return (await raw("GET", path)).arrayBuffer(); });
    if (data === false) return;
    var a = make("a"), url = URL.createObjectURL(new Blob([data]));
    a.href = url; a.download = f.name; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  });
  $("renameIt").addEventListener("click", async function () {
    var f = file, name = (prompt("File name", f.name) || "").trim();
    if (!name || !await save()) return;
    var r = await attempt("rename it", function () { return api(where(f), "PATCH", { name: name }); });
    if (r && file === f) { project = r.project; openFile(r.file, true); }
  });
  $("deleteIt").addEventListener("click", async function () {
    var f = file;
    if (!confirm("Delete " + f.name + "? This can't be undone.")) return;
    clearTimeout(saveTimer); dirty = false;
    await saving;
    var r = await attempt("delete it", function () { return api(where(f), "DELETE"); });
    if (!r || file !== f) return;
    stop(); project = r.project; file = null; $("editor").value = ""; $("output").hidden = true;
    showFile(); showFiles();
  });
  $("swapIt").addEventListener("click", async function () {
    var f = file, path = where(f);
    if ($("editor").readOnly || !await save()) return;
    var now = $("editor").value;
    var old = olds[f.id] !== undefined ? { text: olds[f.id] }
      : await attempt("load the other version", async function () { return { text: await (await raw("GET", path + "?prev=1")).text() }; });
    if (!old || file !== f) return;
    if (!await attempt("swap versions", async function () { await raw("PUT", path + "?prev=1", now); await raw("PUT", path, old.text); })) return;
    texts[f.id] = old.text; olds[f.id] = now;
    if (file === f) { $("editor").value = old.text; dirty = false; fileNote("Switched version"); if (pressed("readIt")) markdown(old.text, $("reader")); }
  });

  /* --- reading view for documents; builds elements, never HTML text --- */
  var TICK = String.fromCharCode(96), FENCE = TICK + TICK + TICK;
  var MARKS = new RegExp("(\\*\\*[^*]+\\*\\*|\\*[^*\\s][^*]*\\*|" + TICK + "[^" + TICK + "]+" + TICK + "|\\[[^\\]]+\\]\\([^)\\s]+\\))");
  function inline(text, parent) {
    text.split(MARKS).forEach(function (s, i) {
      if (i % 2 === 0) { if (s) parent.append(s); return; }
      if (s[0] === TICK) make("code", "", s.slice(1, -1), parent);
      else if (s.slice(0, 2) === "**") make("strong", "", s.slice(2, -2), parent);
      else if (s[0] === "*") make("em", "", s.slice(1, -1), parent);
      else {
        var cut = s.indexOf("]("), url = safeUrl(s.slice(cut + 2, -1));
        if (!url) { parent.append(s); return; }
        var a = make("a", "", s.slice(1, cut), parent);
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.style.color = "inherit";
      }
    });
  }
  function markdown(text, into) {
    into.textContent = "";
    var list = null, para = null, code = null;
    text.split("\n").forEach(function (line) {
      if (code) { if (line.trim() === FENCE) code = null; else code.append(line + "\n"); return; }
      if (line.trim().indexOf(FENCE) === 0) { list = para = null; code = make("code", "", "", make("pre", "", "", into)); return; }
      var m;
      if (!line.trim()) { list = para = null; return; }
      if ((m = line.match(/^(#{1,6})\s+(.*)/))) { list = para = null; inline(m[2], make("h" + Math.min(5, m[1].length + 2), "", "", into)); return; }
      if ((m = line.match(/^\s*(?:[-*+]|(\d+)[.)])\s+(.*)/))) {
        var tag = m[1] ? "OL" : "UL";
        if (!list || list.tagName !== tag) { list = make(tag, "", "", into); if (m[1]) list.start = Number(m[1]); }
        para = null; inline(m[2], make("li", "", "", list)); return;
      }
      if ((m = line.match(/^>\s?(.*)/))) { list = para = null; inline(m[1], make("blockquote", "", "", into)); return; }
      list = null;
      if (para) para.append(" "); else para = make("p", "", "", into);
      inline(line.trim(), para);
    });
  }
  $("readIt").addEventListener("click", function () {
    var on = !pressed("readIt");
    pressed("readIt", on); $("reader").hidden = !on; $("editor").hidden = on;
    if (on) markdown($("editor").value, $("reader"));
  });

  /* --- running code and showing models, in the sealed-off frame --- */
  function print(text, bad) {
    output = (output + text + "\n").slice(-3000);
    var box = $("output"), low = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
    box.hidden = false;
    make("div", bad ? "error" : "", text || " ", box);
    while (box.childNodes.length > 400) box.firstChild.remove();
    if (low) box.scrollTop = box.scrollHeight;
  }
  function stop() {
    if (runner) { runner.remove(); runner = null; }
    running = false; $("stage").hidden = true; $("runIt").textContent = "Run";
  }
  function launch(job) {
    stop();
    runner = make("iframe", "", "", $("stage"));
    runner.job = job; runner.title = "Project output";
    runner.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
    runner.src = "/sandbox";
    $("stage").hidden = job.kind === "py"; // Python shows it only for plots
  }
  addEventListener("message", function (e) {
    if (!runner || e.source !== runner.contentWindow || !e.data || typeof e.data !== "object") return;
    var m = e.data;
    if (m.ready && runner.job) { e.source.postMessage(runner.job, "*"); runner.job = null; }
    if (typeof m.log === "string") print(m.log.slice(0, 4000), m.bad === true);
    if (typeof m.note === "string") fileNote(m.note.slice(0, 200));
    if (m.picture) $("stage").hidden = false;
    if (m.done) { running = false; $("runIt").textContent = "Run"; fileNote("Finished"); if (!output) print("Finished with no output."); }
  });
  function start() {
    if (!file || !runKind(file)) return;
    if ($("editor").readOnly && !busy) return;
    save();
    output = ""; $("output").textContent = ""; $("output").hidden = false;
    launch({ kind: runKind(file), data: $("editor").value });
    running = true; $("runIt").textContent = "Stop";
  }
  $("runIt").addEventListener("click", function () {
    if (!running) { start(); return; }
    stop(); print("Stopped."); fileNote("");
  });

  /* --- AXIOM at the desk --- */
  function deskNow() {
    if (!project) return undefined;
    var d = { id: project.id, file: file ? file.id : undefined };
    if (file && kind(file) === "text" && !$("editor").readOnly) { d.text = $("editor").value; d.output = output; }
    $("editor").readOnly = true; // it may rewrite this file, so hold still
    return d;
  }
  function deskFree() { if (file && texts[file.id] !== undefined) $("editor").readOnly = false; }
  async function deskReply(r) {
    if (!r.project) return;
    var f;
    if (!project || project.id !== r.project.id) { if (project && !await save()) return; enter(r.project); }
    else {
      project = r.project;
      if (file) { file = project.files.find(function (x) { return x.id === file.id; }) || file; showFile(); }
      showFiles();
    }
    (r.wrote || []).forEach(function (w) {
      texts[w.id] = w.text;
      if (w.before !== undefined) olds[w.id] = w.before;
      f = project.files.find(function (x) { return x.id === w.id; });
    });
    setView("projects");
    if (f) { if (!file || file.id !== f.id) { if (!await save()) return; } openFile(f, true); }
    else if (!file && project.files.length) openFile(project.files[0]);
  }

  var STARTERS = {
    md: "# TITLE\n\n",
    py: "# Will a servo hold the forearm? Change the numbers and press Run.\nmass_kg = 0.35       # forearm and hand\nlength_m = 0.25      # elbow to centre of the hand\nservo_kg_cm = 11.0   # stall torque from the datasheet\n\nneeded = mass_kg * length_m * 100\nprint(f\"Needed to hold it level: {needed:.1f} kg-cm\")\nprint(f\"Safety factor: {servo_kg_cm / needed:.2f} (aim for 2 or more)\")\n",
    js: "// console.log prints below. The page beside this is yours to draw on.\nconst angles = [0, 30, 60, 90];\nfor (const a of angles) console.log(a + \" degrees = \" + (a * Math.PI / 180).toFixed(3) + \" radians\");\n",
    html: "<!DOCTYPE html>\n<html>\n<head>\n<style>\n  body { font-family: system-ui; padding: 24px; }\n</style>\n</head>\n<body>\n  <h1>TITLE</h1>\n  <button onclick=\"this.textContent = 'Clicked'\">Press me</button>\n</body>\n</html>\n",
    sim: "// A two-joint robot arm that reaches for your mouse.\nconst UPPER = 130, FORE = 105;   // link lengths\nconst MAX_SPEED = 2.5;           // radians per second\n\nconst canvas = document.body.appendChild(document.createElement(\"canvas\"));\nconst c = canvas.getContext(\"2d\");\nlet target = { x: 120, y: -120 }, shoulder = -1, elbow = 1, last = performance.now();\n\nfunction fit() { canvas.width = innerWidth; canvas.height = innerHeight; }\naddEventListener(\"resize\", fit); fit();\naddEventListener(\"pointermove\", (e) => {\n    target = { x: e.clientX - canvas.width / 2, y: e.clientY - canvas.height * 0.7 };\n});\n\n// Inverse kinematics: which joint angles put the hand on the target?\nfunction solve(x, y) {\n    const d = Math.max(Math.abs(UPPER - FORE), Math.min(Math.hypot(x, y), UPPER + FORE - 0.01));\n    const bend = Math.acos((d * d - UPPER * UPPER - FORE * FORE) / (2 * UPPER * FORE));\n    const lift = Math.atan2(y, x) - Math.atan2(FORE * Math.sin(bend), UPPER + FORE * Math.cos(bend));\n    return [lift, bend];\n}\nfunction toward(now, goal, step) {\n    const gap = Math.atan2(Math.sin(goal - now), Math.cos(goal - now));\n    return now + Math.max(-step, Math.min(step, gap));\n}\n\nfunction frame(t) {\n    const step = MAX_SPEED * Math.min(0.05, (t - last) / 1000); last = t;\n    const [a, b] = solve(target.x, target.y);\n    shoulder = toward(shoulder, a, step); elbow = toward(elbow, b, step);\n    const ex = UPPER * Math.cos(shoulder), ey = UPPER * Math.sin(shoulder);\n    const hx = ex + FORE * Math.cos(shoulder + elbow), hy = ey + FORE * Math.sin(shoulder + elbow);\n\n    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);\n    c.translate(canvas.width / 2, canvas.height * 0.7);\n    c.strokeStyle = \"#596067\"; c.beginPath(); c.arc(0, 0, UPPER + FORE, 0, 7); c.stroke();\n    c.strokeStyle = \"#e4e8ea\"; c.lineWidth = 12; c.lineCap = c.lineJoin = \"round\";\n    c.beginPath(); c.moveTo(0, 0); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke(); c.lineWidth = 1;\n    c.fillStyle = \"#8c949b\";\n    for (const [x, y] of [[0, 0], [ex, ey], [hx, hy]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }\n    c.fillStyle = \"#fff\"; c.beginPath(); c.arc(target.x, target.y, 4, 0, 7); c.fill();\n    requestAnimationFrame(frame);\n}\nrequestAnimationFrame(frame);\n"
  };
`;
