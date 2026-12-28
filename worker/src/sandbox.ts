// The page project code runs in and 3D models open in, served at "/sandbox".
//
// It is sealed off on purpose: the "sandbox" policy gives it no origin, so it
// cannot read the dashboard, its token or its storage, and connect-src lets it
// reach only the library CDN. It talks to the dashboard by postMessage alone.

export const SANDBOX_CSP = [
  "sandbox allow-scripts allow-pointer-lock",
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net",
  "worker-src blob:",
  "connect-src blob: data: https://cdn.jsdelivr.net",
  "style-src 'unsafe-inline'",
  "img-src blob: data:",
  "media-src blob: data:",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

// No backticks or dollar-brace inside. Backslashes are fine (String.raw).
export const SANDBOX = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Project runner</title>
<script type="importmap">{"imports":{
  "three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js",
  "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
}}</script>
<style>
  :root { color-scheme: dark; }
  html, body { margin: 0; height: 100%; background: #15171a; color: #eef0f1; font: 14px/1.5 system-ui, sans-serif; }
  canvas { display: block; }
  .shot { display: block; max-width: 100%; max-height: 100%; margin: auto; }
  .bar { position: fixed; left: 10px; bottom: 10px; right: 10px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .bar button { font: inherit; font-size: 13px; color: inherit; background: #2c3034; border: 1px solid #596067; border-radius: 3px; padding: 4px 10px; cursor: pointer; }
  .bar span { color: #a9b0b6; font-size: 13px; margin-left: auto; }
</style>
</head>
<body>
<script>
(function () {
  var home = window.parent, CDN = "https://cdn.jsdelivr.net/";
  function tell(m) { home.postMessage(m, "*"); }
  function show(x) {
    if (typeof x === "string") return x;
    if (x instanceof Error) return x.name + ": " + x.message;
    try { var j = JSON.stringify(x); return j === undefined ? String(x) : j; } catch (e) { return String(x); }
  }
  var second = 0, lines = 0;
  ["log", "info", "debug", "warn", "error"].forEach(function (k) {
    var real = console[k];
    console[k] = function () {
      real.apply(console, arguments);
      var now = Math.floor(Date.now() / 1000);
      if (now !== second) { second = now; lines = 0; }
      if (++lines === 1001) throw new Error("Stopped: more than 1000 lines of output in a second");
      if (lines < 1001) tell({ log: Array.prototype.map.call(arguments, show).join(" ").slice(0, 4000), bad: k === "error" });
    };
  });
  function listen() {
    addEventListener("error", function (e) { tell({ log: (e.message || "Couldn't load something") + (e.lineno ? " (line " + e.lineno + ")" : ""), bad: true }); });
    addEventListener("unhandledrejection", function (e) { tell({ log: show(e.reason), bad: true }); });
  }
  listen();

  function runJs(code) {
    var s = document.createElement("script");
    s.type = "module"; s.textContent = code;
    document.body.appendChild(s);
  }
  function runHtml(code) {
    document.open(); listen(); document.write(code); document.close();
  }

  /* Python runs in a worker, so a stuck script can't freeze the page. */
  function pyWorker() {
    var second = 0, lines = 0;
    function out(bad) {
      return function (s) {
        if (s.indexOf("Matplotlib is building the font cache") === 0) return;
        var now = Math.floor(Date.now() / 1000);
        if (now !== second) { second = now; lines = 0; }
        if (++lines <= 1000) postMessage({ log: s.slice(0, 4000), bad: bad });
        else if (lines === 1001) postMessage({ flood: true });
      };
    }
    self.onmessage = async function (e) {
      try {
        importScripts(e.data.cdn + "pyodide.js");
        var py = await loadPyodide({ indexURL: e.data.cdn, stdout: out(false), stderr: out(true) });
        postMessage({ note: "Running" });
        py.runPython("import os; os.environ['MPLBACKEND'] = 'AGG'");
        await py.loadPackagesFromImports(e.data.code, { messageCallback: function () {} });
        await py.runPythonAsync(e.data.code);
        var pics = py.runPython([
          "import sys",
          "def _axiom_figures():",
          "    if 'matplotlib.pyplot' not in sys.modules: return []",
          "    import io, base64, matplotlib.pyplot as plt",
          "    out = []",
          "    for n in plt.get_fignums():",
          "        b = io.BytesIO(); plt.figure(n).savefig(b, format='png', dpi=110)",
          "        out.append(base64.b64encode(b.getvalue()).decode())",
          "    return out",
          "_axiom_figures()"
        ].join("\n"));
        postMessage({ pics: pics.toJs(), done: true });
      } catch (err) {
        // Keep the user's part of the traceback, not Pyodide's own frames.
        var t = String(err.message || err), at = t.indexOf('File "<exec>"');
        postMessage({ log: at > 0 ? "Traceback:\n  " + t.slice(at) : t, bad: true, done: true });
      }
    };
  }
  function runPy(code) {
    var url = URL.createObjectURL(new Blob(["(" + pyWorker + ")()"], { type: "text/javascript" }));
    var w = new Worker(url);
    tell({ note: "Starting Python (slower the first time)" });
    w.onmessage = function (e) {
      if (e.data.flood) { w.terminate(); tell({ log: "Stopped: more than 1000 lines of output in a second", bad: true, done: true }); return; }
      (e.data.pics || []).forEach(function (p) {
        var i = document.createElement("img");
        i.className = "shot"; i.alt = "Plot"; i.src = "data:image/png;base64," + p;
        document.body.appendChild(i);
      });
      if (e.data.pics && e.data.pics.length) tell({ picture: true });
      if (e.data.pics) delete e.data.pics;
      tell(e.data);
    };
    w.onerror = function (e) { tell({ log: "Python couldn't start: " + e.message, bad: true, done: true }); };
    w.postMessage({ code: code, cdn: CDN + "pyodide/v0.27.0/full/" });
  }

  function showImage(data, ext) {
    var type = ext === "svg" ? "image/svg+xml" : "image/" + (ext === "jpg" ? "jpeg" : ext);
    var i = document.createElement("img");
    i.className = "shot"; i.alt = "";
    i.onload = function () { tell({ note: i.naturalWidth + " x " + i.naturalHeight }); };
    i.src = URL.createObjectURL(new Blob([data], { type: type }));
    document.body.appendChild(i);
  }

  /* ---------- 3D models ---------- */
  function script(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = function () { no(new Error("the 3D library didn't load")); };
      document.head.appendChild(s);
    });
  }
  async function readModel(THREE, data, ext) {
    var add = "three/addons/loaders/", skin = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, metalness: 0.25, roughness: 0.55, side: THREE.DoubleSide });
    var words = function () { return new TextDecoder().decode(data); }, g;
    if (ext === "stl") {
      g = new (await import(add + "STLLoader.js")).STLLoader().parse(data);
      g.computeVertexNormals(); // some programs export blank ones, which render black
      return new THREE.Mesh(g, skin);
    }
    if (ext === "ply") {
      g = new (await import(add + "PLYLoader.js")).PLYLoader().parse(data);
      if (!g.attributes.normal) g.computeVertexNormals();
      return new THREE.Mesh(g, skin);
    }
    if (ext === "obj") {
      g = new (await import(add + "OBJLoader.js")).OBJLoader().parse(words());
      g.traverse(function (o) { if (o.isMesh) o.material = skin; });
      return g;
    }
    if (ext === "3mf") return new (await import(add + "3MFLoader.js")).ThreeMFLoader().parse(data);
    if (ext === "glb" || ext === "gltf") {
      var gltf = new (await import(add + "GLTFLoader.js")).GLTFLoader();
      return (await gltf.parseAsync(ext === "glb" ? data : words(), "")).scene;
    }
    // STEP and IGES: a CAD kernel turns the exact shapes into triangles.
    var kit = CDN + "npm/occt-import-js@0.0.23/dist/";
    await script(kit + "occt-import-js.js");
    var occt = await occtimportjs({ locateFile: function (f) { return kit + f; } });
    var iges = ext === "igs" || ext === "iges", r = (iges ? occt.ReadIgesFile : occt.ReadStepFile)(new Uint8Array(data), null);
    if (!r.success) throw new Error("the CAD file couldn't be read");
    var group = new THREE.Group();
    r.meshes.forEach(function (m) {
      var b = new THREE.BufferGeometry();
      b.setAttribute("position", new THREE.Float32BufferAttribute(m.attributes.position.array, 3));
      if (m.attributes.normal) b.setAttribute("normal", new THREE.Float32BufferAttribute(m.attributes.normal.array, 3));
      b.setIndex(m.index.array);
      if (!m.attributes.normal) b.computeVertexNormals();
      var s = skin.clone();
      if (m.color) s.color.setRGB(m.color[0], m.color[1], m.color[2], THREE.SRGBColorSpace);
      group.add(new THREE.Mesh(b, s));
    });
    return group;
  }
  async function showModel(data, ext) {
    tell({ note: "Opening the model" });
    var THREE = await import("three"), Orbit = (await import("three/addons/controls/OrbitControls.js")).OrbitControls;
    var model = await readModel(THREE, data, ext);
    var size = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3()); // in the file's own axes
    var scene = new THREE.Scene(), pivot = new THREE.Group();
    // CAD files point Z up; the viewer points Y up.
    if (["stl", "3mf", "step", "stp", "iges", "igs", "ply"].indexOf(ext) >= 0) pivot.rotation.x = -Math.PI / 2;
    pivot.add(model); scene.add(pivot);
    pivot.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(pivot, true), mid = box.getCenter(new THREE.Vector3());
    var r = box.getSize(new THREE.Vector3()).length() / 2;
    if (!(r > 0)) throw new Error("there is no shape in this file");
    pivot.position.sub(mid);
    var cam = new THREE.PerspectiveCamera(40, 1, r / 100, r * 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x33383d, 1.6));
    var sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(1, 2, 1.5); cam.add(sun); scene.add(cam);
    var grid = new THREE.GridHelper(r * 4, 20, 0x596067, 0x2c3034); grid.position.y = box.min.y - mid.y; scene.add(grid);
    var gl = new THREE.WebGLRenderer({ antialias: true });
    gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setClearColor(0x15171a);
    document.body.appendChild(gl.domElement);
    var orbit = new Orbit(cam, gl.domElement);
    function draw() { gl.render(scene, cam); }
    function look(x, y, z) { cam.position.set(x, y, z).normalize().multiplyScalar(r * 3.2); orbit.target.set(0, 0, 0); orbit.update(); draw(); }
    function fit() { gl.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); draw(); }
    orbit.addEventListener("change", draw); addEventListener("resize", fit); fit(); look(1, 0.8, 1.2);

    var tris = 0;
    model.traverse(function (o) { if (o.isMesh) tris += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    var bar = document.createElement("div"); bar.className = "bar"; document.body.appendChild(bar);
    function button(name, f) { var b = document.createElement("button"); b.textContent = name; b.onclick = f; bar.appendChild(b); }
    button("Corner", function () { look(1, 0.8, 1.2); });
    button("Front", function () { look(0, 0, 1); });
    button("Side", function () { look(1, 0, 0); });
    button("Top", function () { look(0, 1, 0.0001); });
    button("Wireframe", function () {
      model.traverse(function (o) { if (o.isMesh) [].concat(o.material).forEach(function (m) { m.wireframe = !flat; }); });
      flat = !flat; draw();
    });
    var flat = false, info = document.createElement("span");
    var n = function (v) { return Number(v.toPrecision(4)).toLocaleString(); };
    info.textContent = "X " + n(size.x) + ", Y " + n(size.y) + ", Z " + n(size.z) + (ext === "glb" || ext === "gltf" ? " m" : " units (usually mm)");
    bar.appendChild(info);
    tell({ note: Math.round(tris).toLocaleString() + " triangles" });
  }

  var started = false;
  addEventListener("message", function (e) {
    if (e.source !== home || started) return;
    started = true;
    var j = e.data;
    if (j.kind === "js") runJs(j.data);
    else if (j.kind === "html") runHtml(j.data);
    else if (j.kind === "py") runPy(j.data);
    else if (j.kind === "image") showImage(j.data, j.ext);
    else if (j.kind === "model") showModel(j.data, j.ext).catch(function (err) { tell({ log: "Couldn't open the model: " + show(err), bad: true, note: "Couldn't open it" }); });
  });
  tell({ ready: true });
})();
</script>
</body>
</html>`;
