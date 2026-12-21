// work/lite/pad.js
var windowsLayout = /Windows/i.test(navigator.platform || navigator.userAgent);
var keys = [];
function row(y, x2, layout) {
  for (const token of layout.split(" ")) {
    const [id, label, w] = token.split(":"), width = Number(w) || 1;
    if (id !== "_") {
      const code = /^[A-Z]$/.test(id) ? "Key" + id : /^\d$/.test(id) ? "Digit" + id : id;
      keys.push({ code, label: label || id, x: x2 + width / 2, y, width });
    }
    x2 += width;
  }
}
row(0, 0, "Escape:esc 1 2 3 4 5 6 7 8 9 0 Minus:- Equal:= Backspace:\u232B:2");
row(1, 0, "Tab:\u21E5:1.5 Q W E R T Y U I O P BracketLeft:[ BracketRight:] Backslash:\\:1.5");
row(2, 0, "CapsLock:\u21EA:1.75 A S D F G H J K L Semicolon:; Quote:\u02BC Enter:\u21A9:2.25");
row(3, 0, "ShiftLeft:\u21E7:2.25 Z X C V B N M Comma:, Period:. Slash:/ ShiftRight:\u21E7:1.75 ArrowUp:\u2191");
row(4, 0, `ControlLeft:${windowsLayout ? "Ctrl" : "\u2303"}:1.25 AltLeft:${windowsLayout ? "Alt" : "\u2325"}:1.25 MetaLeft:${windowsLayout ? "Win" : "\u2318"}:1.5 Space:Space:5.5 MetaRight:${windowsLayout ? "Win" : "\u2318"}:1.5 AltRight:${windowsLayout ? "Alt" : "\u2325"} ArrowLeft:\u2190 ArrowDown:\u2193 ArrowRight:\u2192`);
var byCode = new Map(keys.map((key, i2) => [key.code, i2]));
var mist = "#b4c6e5";
var ink = "#35405c";
var white = "#fffdf8";
function round(c, x2, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x2, y, w, h, r);
  c.fill();
}
var pitch = 53;
var rowPitch = 43;
var cx = 632;
var cy = 876;
var tilt = 0.68;
var depth = 69e-5;
function project(x2, y) {
  const h = (y - cy) * tilt, k = 1 / (1 - depth * h);
  return { x: cx + (x2 - cx) * k, y: cy + h * k, k };
}
function deskPoint(x2, y) {
  const k = 1 + depth * (y - cy);
  return { x: cx + (x2 - cx) / k, y: cy + (y - cy) / (k * tilt) };
}
function place(c, x2, y) {
  const p = project(x2, y);
  c.transform(p.k, 0, p.k * tilt * depth * (p.x - cx), p.k * p.k * tilt, p.x, p.y);
}
function surface(c, x2, y, w, h, r, fill, lip = 0) {
  c.beginPath();
  for (const [u, v, start] of [[x2 + w - r, y + r, -1], [x2 + w - r, y + h - r, 0], [x2 + r, y + h - r, 1], [x2 + r, y + r, 2]]) {
    for (let i2 = 0; i2 <= 10; i2++) {
      const a = (start + i2 / 10) * Math.PI / 2, p = project(u + r * Math.cos(a), v + r * Math.sin(a));
      c.lineTo(p.x, p.y + lip);
    }
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function center(key) {
  return { x: cx + (7.5 - key.x) * pitch, y: cy + (2 - key.y) * rowPitch, w: pitch * key.width - 5 };
}
function cap(c, key, down) {
  const { x: x2, y, w } = center(key);
  const accent = key.code === "Escape" || key.code === "Enter";
  const modifier = key.code.startsWith("Meta") || key.code.startsWith("Alt");
  const fill = down ? "#ffd384" : accent ? "#f3b19b" : modifier ? mist : key.width > 1 || key.code.startsWith("Arrow") ? "#e0e5ed" : white;
  c.save();
  place(c, x2, y);
  round(c, -w / 2, -19, w, 39, 7, down ? ink : "#99a4b6");
  round(c, -w / 2, -19, w, 36, 7, fill);
  c.rotate(Math.PI);
  c.scale(1, 1.33);
  c.fillStyle = "#30384b";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "600 " + (key.label.length > 2 ? 14 : 18) + "px -apple-system, system-ui, sans-serif";
  c.fillText(key.code === "Space" ? "\u2726" : key.label, 0, 0.5, w - 5);
  c.restore();
}
function base(c) {
  const w = 15 * pitch + 30, h = 5 * rowPitch + 28, l = cx - w / 2, t = cy - h / 2;
  surface(c, l, t, w, h, 22, "#56647d", 7);
  surface(c, l, t, w, h, 22, "#56647d");
  surface(c, l + 2, t + 3, w - 4, h - 6, 20, "#f4f4f1");
  surface(c, l + 9, t + 11, w - 18, h - 22, 15, "#b3bdcc");
  for (const key of keys) cap(c, key, false);
}
var shell = new Path2D("M0 -98 C-39 -98 -55 -73 -54 -39 C-53 -17 -49 1 -50 20 L-52 68 Q-53 88 -34 92 Q0 99 34 92 Q53 88 52 68 L50 20 C49 1 53 -17 54 -39 C55 -73 39 -98 0 -98Z");
var buttonFace = new Path2D("M2 2 Q23 1 46 -9 L49 69 Q49 86 33 89 Q18 92 2 92Z");
function mouse(c, x2, y, b) {
  const pos = project(116 + x2 * 29, 876 + y * 62);
  c.save();
  c.translate(pos.x, pos.y);
  c.rotate(-0.06 * x2);
  c.scale(pos.k, pos.k * 0.82);
  c.save();
  c.translate(0, 5);
  c.fillStyle = "#56647d";
  c.fill(shell);
  c.restore();
  c.fillStyle = "#d5dbe4";
  c.fill(shell);
  c.lineWidth = 1.6;
  c.strokeStyle = "#56647d";
  c.stroke(shell);
  c.save();
  c.scale(0.94, 0.98);
  c.fillStyle = white;
  c.fill(shell);
  c.restore();
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = b & (side === 1 ? 1 : 2) ? "#ffd384" : "#e0e5ed";
    c.fill(buttonFace);
    c.strokeStyle = "#8994a7";
    c.stroke(buttonFace);
    c.restore();
  }
  for (const h of [-20, 6]) {
    round(c, 48, h, 5, 22, 2, "#56647d");
    round(c, 49, h + 1, 3, 18, 1, "#b4c6e5");
  }
  round(c, -11, 15, 22, 51, 10, "#35405c");
  round(c, -7.5, 19, 15, 41, 7, b & 4 ? mist : "#faf8f2");
  for (let i2 = 24; i2 < 59; i2 += 5) round(c, -6, i2, 12, 2, 1, "#adb7cb");
  c.save();
  c.translate(0, -53);
  c.rotate(Math.PI);
  c.strokeStyle = "#536892";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 13, 0, Math.PI * 1.5);
  c.stroke();
  c.fillStyle = "#536892";
  c.fillRect(0, -3, 16, 6);
  c.restore();
  c.restore();
}
function bubble(c, key, progress, opacity, places) {
  const point2 = center(key), pos = project(point2.x, point2.y), w = Math.max(69, 25 + key.label.length * 15);
  const x2 = Math.max(w / 2 + 5, Math.min(1115 - w / 2, pos.x));
  let y = pos.y - 82;
  for (const other of places) if (Math.abs(other.x - x2) < (w + other.w) / 2 + 4 && Math.abs(other.y - y) < 74) y = other.y - 76;
  while (places.some((p) => Math.abs(p.x - x2) < (w + p.w) / 2 + 4 && Math.abs(p.y - y) < 74)) y -= 76;
  places.push({ x: x2, y, w });
  c.save();
  c.globalAlpha = opacity;
  c.translate(x2, y + 32 * (1 - progress));
  c.scale(progress, progress);
  round(c, -w / 2, -34, w, 73, 15, ink);
  round(c, -w / 2 + 4, -30, w - 8, 64, 12, mist);
  round(c, -w / 2 + 4, -30, w - 8, 58, 12, white);
  c.fillStyle = ink;
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.font = "bold " + (key.label.length > 1 ? 25 : 36) + "px system-ui";
  c.fillText(key.label, 0, -1, w - 13);
  c.restore();
}
function keyboardScene(output2, ui2) {
  const $3 = (s) => document.querySelector(s), toggle2 = $3("#scene"), floating = $3("#floatKey");
  const sceneZoom = () => Math.max(0.6, Math.min(1.6, Number(ui2.sceneZoom?.()) || 1)), padScale = () => Math.max(0.5, Math.min(1.5, Number(ui2.padScale?.()) || 1));
  const layer = document.createElement("canvas"), cache2 = document.createElement("canvas"), c = layer.getContext("2d");
  layer.style.pointerEvents = "none";
  layer.hidden = true;
  $3("canvas").after(layer);
  let activitySocket, pulseAt = -Infinity;
  const typing = $3("#typing"), info = $3("#typingInfo");
  function stopActivity() {
    const old = activitySocket;
    activitySocket = null;
    old?.close();
    pulseAt = -Infinity;
    typing.setAttribute("aria-pressed", "false");
    info.textContent = "\u5176\u4ED6\u7A97\u53E3\u6253\u5B57\u65F6\u6D6E\u8D77 \u2022\u2022\u2022\uFF0C\u4E0D\u8BFB\u53D6\u5177\u4F53\u952E\u4F4D\u3002";
  }
  let explicitlyHidden = false;
  let enabled = false, show = true, buttons = 0, x2 = 0, y = 0, click = 0, until = 0, previous = "", state;
  const held = /* @__PURE__ */ new Map(), touches = /* @__PURE__ */ new Map(), animation = /* @__PURE__ */ new Map(), globalKeys = /* @__PURE__ */ new Set();
  addEventListener("xingjing-global-keys", (e) => {
    globalKeys.clear();
    for (const value of Array.isArray(e.detail) ? e.detail : []) {
      const code = String(value);
      const id = byCode.get(/^[A-Z]$/i.test(code) ? "Key" + code.toUpperCase() : code);
      if (id !== void 0) globalKeys.add(id);
    }
    previous = "";
  });
  function reset() {
    held.clear();
    touches.clear();
    animation.clear();
    buttons = 0;
    until = 0;
    previous = "";
  }
  function choose(value) {
    explicitlyHidden = !value;
    enabled = value;
    if (!value) globalKeys.clear();
    reset();
    $3("#stage").classList.toggle("withKeys", enabled);
    toggle2.setAttribute("aria-pressed", enabled);
    $3("#padOptions").hidden = !enabled;
    $3("footer span").textContent = enabled ? "\u952E\u9F20\u5C55\u793A\u4E2D\u3000\u3000\u70B9\u51FB\u53F3\u4E0A\u89D2\u5168\u5C4F\u3000\u3000Esc\u3000\u9000\u51FA\u5168\u5C4F" : "1\u20138\u3000\u8868\u60C5\u3000\u3000 F\u3000\u5168\u5C4F\u3000\u3000 C\u3000\u6821\u51C6\u3000\u3000 Esc\u3000\u9000\u51FA\u5168\u5C4F";
    $3("#full").title = enabled ? "\u5168\u5C4F\u9884\u89C8" : "\u5168\u5C4F\u9884\u89C8 (F)";
  }
  if (!output2) {
    typing.onclick = () => {
      if (activitySocket) return stopActivity();
      const ws2 = activitySocket = new WebSocket("ws://" + location.host + "/typing");
      info.textContent = "\u6B63\u5728\u8FDE\u63A5\u672C\u673A\u2026";
      ws2.onmessage = (e) => {
        if (activitySocket !== ws2) return;
        if (e.data === "ready") {
          typing.setAttribute("aria-pressed", "true");
          info.textContent = "\u5DF2\u5F00\u542F \xB7 \u5176\u4ED6\u7A97\u53E3\u4EC5\u663E\u793A \u2022\u2022\u2022\uFF0C\u4E0D\u8BFB\u53D6\u952E\u4F4D\u3002";
        } else if (e.data === "pulse" && !document.hasFocus()) pulseAt = performance.now();
      };
      ws2.onclose = () => {
        if (activitySocket === ws2) {
          stopActivity();
          info.textContent = "\u65E0\u6CD5\u8FDE\u63A5\uFF0C\u8BF7\u91CD\u542F\u65B0\u7248\u661F\u955C\u3002";
        }
      };
    };
    addEventListener("pagehide", stopActivity);
    addEventListener("focus", () => {
      pulseAt = -Infinity;
    });
    toggle2.onclick = () => {
      choose(!enabled);
      toggle2.blur();
    };
    floating.onclick = () => {
      show = !show;
      floating.setAttribute("aria-pressed", show);
      floating.blur();
    };
    addEventListener("keydown", (e) => {
      const id = byCode.get(e.code);
      if (!enabled || id === void 0 || e.repeat || e.target.closest("input,textarea,select,[contenteditable]")) return;
      if (!e.metaKey && !e.ctrlKey && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(e.code) && !e.target.matches("button:focus-visible")) e.preventDefault();
      held.set(id, Infinity);
    });
    addEventListener("keyup", (e) => {
      const id = byCode.get(e.code);
      if (held.has(id)) held.set(id, performance.now() + 60);
      if (e.code.startsWith("Meta")) held.clear();
    });
    addEventListener("blur", reset);
    const stage3 = $3("#stage");
    stage3.addEventListener("pointerdown", (e) => {
      if (!enabled || e.button || stage3.classList.contains("edit") || e.target.localName !== "canvas") return;
      const zoom = sceneZoom() * padScale();
      const r = layer.getBoundingClientRect(), k = Math.min(r.width / 1120, r.height / 1032) * zoom;
      const { x: u, y: v } = deskPoint((e.clientX - r.left - r.width / 2) / k + 560, (e.clientY - r.top - r.height / 2) / k + 500);
      const id = keys.findIndex((key) => {
        const { x: x3, y: y2, w } = center(key);
        return Math.abs(u - x3) <= w / 2 + 1 && Math.abs(v - y2) < rowPitch / 2;
      });
      if (id < 0) return;
      stage3.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, id);
      e.stopPropagation();
    });
    for (const event of ["pointercancel", "pointerup", "lostpointercapture"]) stage3.addEventListener(event, (e) => {
      const id = touches.get(e.pointerId);
      if (id === void 0) return;
      touches.delete(e.pointerId);
      if (!held.has(id)) held.set(id, performance.now() + 85);
    });
    for (const name of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) addEventListener(name, (e) => {
      if (!enabled || touches.has(e.pointerId)) return;
      x2 = Math.max(-1, Math.min(1, 2 * e.clientX / innerWidth - 1));
      y = Math.max(-1, Math.min(1, 2 * e.clientY / innerHeight - 1));
      if (e.buttons && buttons !== e.buttons) {
        click = e.buttons;
        until = performance.now() + 110;
      }
      buttons = e.buttons;
    });
  }
  let mx = 0, my = 0;
  function tick(now, dt, remote2) {
    if (!output2) {
      for (const [id, end] of held) if (now > end) held.delete(id);
      const t = 1 - Math.exp(-30 * dt);
      mx += (x2 - mx) * t;
      my += (y - my) * t;
      state = enabled ? { typing: now - pulseAt < 350 ? Math.max(0, now - pulseAt) : null, x: mx, y: my, b: buttons || (now < until ? click : 0), keys: [.../* @__PURE__ */ new Set([...held.keys(), ...touches.values(), ...globalKeys])], show } : null;
    } else {
      if (remote2 !== void 0) explicitlyHidden = remote2 === false;
      const base2 = remote2 || { x: 0, y: 0, b: 0, keys: [], show: true };
      state = explicitlyHidden ? null : { ...base2, keys: [.../* @__PURE__ */ new Set([...base2.keys || [], ...globalKeys])] };
    }
    ui2.setScene(!!state);
    if (layer.hidden === !!state) {
      layer.hidden = !state;
      animation.clear();
      previous = "";
    }
    if (!state) return explicitlyHidden ? false : null;
    for (const id of state.keys) if (keys[id] && (!animation.has(id) || animation.get(id).end)) animation.set(id, { start: now });
    for (const [id, a] of animation) {
      if (!state.keys.includes(id) && !a.end) a.end = Math.max(a.start + 150, now);
      if (now > a.end + 140) animation.delete(id);
    }
    return state;
  }
  function paint(now) {
    if (!state) return;
    const screen = $3("canvas"), w = screen.width, h = screen.height;
    const zoom = sceneZoom(), pad2 = padScale();
    const scaledK = Math.min(w / 1120, h / 1032) * zoom, stage3 = $3("#stage");
    if (stage3.dataset.sceneZoom !== String(zoom)) stage3.dataset.sceneZoom = String(zoom);
    const signature = [w, h, zoom, pad2, state.x.toFixed(3), state.y.toFixed(3), state.b, state.show, state.keys.join("-")].join();
    const moving = state.typing != null || [...animation.values()].some((a) => a.end || now - a.start < 160);
    if (!moving && signature === previous) return;
    previous = moving ? "" : signature;
    if (cache2.width !== w || cache2.height !== h || cache2.zoom !== zoom || cache2.pad !== pad2 || !cache2.ready) {
      cache2.width = layer.width = w;
      cache2.height = layer.height = h;
      const b = cache2.getContext("2d"), k2 = scaledK * pad2;
      b.setTransform(k2, 0, 0, k2, w / 2 - 560 * k2, h / 2 - 500 * k2);
      base(b);
      cache2.zoom = zoom;
      cache2.pad = pad2;
      cache2.ready = true;
    }
    const k = scaledK * pad2;
    c.resetTransform();
    c.clearRect(0, 0, w, h);
    c.drawImage(cache2, 0, 0);
    c.setTransform(k, 0, 0, k, w / 2 - 560 * k, h / 2 - 500 * k);
    mouse(c, state.x, state.y, state.b);
    for (const id of state.keys) if (keys[id]) cap(c, keys[id], true);
    const places = [];
    if (state.show && state.typing != null) {
      const t = state.typing;
      bubble(c, { ...keys[byCode.get("Space")], label: "\u2022\u2022\u2022" }, 1 - 0.23 * Math.exp(-t / 45), Math.min(1, (350 - t) / 120), places);
    }
    if (state.show) for (const [id, a] of [...animation].slice(-8)) {
      const t = Math.min(1, Math.max(0, (now - a.start) / 150)), fade = a.end ? Math.min(1, Math.max(0, (now - a.end) / 140)) : 0;
      bubble(c, keys[id], 1 - 0.35 * (1 - t) ** 3 + 0.09 * Math.sin(Math.PI * t) - 0.13 * fade, 1 - fade, places);
    }
  }
  return { tick, paint };
}

// packages/runtime/src/engine/cloth-grid.js
function sampleLine(line2, fraction) {
  const lengths = [0];
  for (let i3 = 1; i3 < line2.length; i3++) lengths.push(lengths.at(-1) + Math.hypot(line2[i3][0] - line2[i3 - 1][0], line2[i3][1] - line2[i3 - 1][1]));
  const distance2 = Math.max(0, Math.min(1, fraction)) * lengths.at(-1);
  let i2 = 1;
  while (i2 < line2.length - 1 && lengths[i2] < distance2) i2++;
  const t = (distance2 - lengths[i2 - 1]) / Math.max(1e-9, lengths[i2] - lengths[i2 - 1]);
  return line2[i2 - 1].map((v, axis) => v + (line2[i2][axis] - v) * t);
}
var lineLength = (line2) => line2.slice(1).reduce((s, p, i2) => s + Math.hypot(p[0] - line2[i2][0], p[1] - line2[i2][1]), 0);
function crossingFraction(seam, tier) {
  let walked = 0;
  const total = lineLength(seam), hits = [];
  for (let i2 = 1; i2 < seam.length; i2++) {
    const a = seam[i2 - 1], b = seam[i2], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    for (let j = 1; j < tier.length; j++) {
      const c = tier[j - 1], d = tier[j], ex = d[0] - c[0], ey = d[1] - c[1], det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / det;
      const v = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / det;
      if (u >= -1e-8 && u <= 1 + 1e-8 && v >= -1e-8 && v <= 1 + 1e-8) hits.push((walked + u * length) / total);
    }
    walked += length;
  }
  const unique = hits.filter((v, i2) => hits.findIndex((w) => Math.abs(v - w) < 1e-7) === i2);
  if (unique.length !== 1) throw new RangeError("Each tier must cross every column exactly once");
  return unique[0];
}
function clothGrid(c) {
  const custom = !!(c.seams?.length || c.tiers?.length);
  const cols = c.seams?.length || (c.columns ?? 8);
  const seams = c.seams?.length ? c.seams : Array.from({ length: cols }, (_, k) => [sampleLine(c.waist, k / (cols - 1)), sampleLine(c.hem, k / (cols - 1))]);
  if (custom && seams.some((s) => lineLength(s) < 1)) throw new RangeError("Columns must have nonzero source length");
  const joints = seams.map((line2) => [0, ...c.tiers?.length ? c.tiers.map((t) => crossingFraction(line2, t)) : [0.5], 1]);
  for (const js of joints) if (js.some((v, i2) => i2 > 0 && v - js[i2 - 1] < 1e-3)) throw new RangeError("Tier intersections must be ordered from waist to hem, with nonzero links");
  const n = joints[0].length - 1;
  const subdivisions = custom ? Math.max(2, Math.ceil(((c.rows ?? 5) - 1) / n)) : 0;
  const rows = custom ? n * subdivisions + 1 : c.rows ?? 5;
  const rest = new Float64Array(rows * cols * 2), fractions = [];
  for (let k = 0; k < cols; k++) {
    fractions[k] = [];
    for (let r = 0; r < rows; r++) {
      const segment = custom ? Math.min(n - 1, Math.floor(r / subdivisions)) : 0;
      const u = custom ? (r - segment * subdivisions) / subdivisions : r / (rows - 1);
      const v = custom ? joints[k][segment] + (joints[k][segment + 1] - joints[k][segment]) * u : u;
      fractions[k].push(v);
      rest.set(sampleLine(seams[k], v), (r * cols + k) * 2);
    }
  }
  if (custom) for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) {
    const a = (r * cols + k) * 2, b = a + 2, d = a + cols * 2, c2 = d + 2;
    const cross = (i2, j, l) => (rest[j] - rest[i2]) * (rest[l + 1] - rest[i2 + 1]) - (rest[j + 1] - rest[i2 + 1]) * (rest[l] - rest[i2]);
    if (cross(a, b, c2) <= 1e-6 || cross(a, c2, d) <= 1e-6) throw new RangeError("Columns must be ordered left to right without crossing");
  }
  return { custom, cols, rows, rest, seams, joints, fractions, lengths: seams.map(lineLength), top: seams.map((s) => s[0]) };
}

// packages/runtime/src/rig/validate.ts
var number = (v, p, e) => {
  if (typeof v !== "number" || !Number.isFinite(v)) e.push(`${p}: expected a finite number`);
};
var positive = (v, p, e) => {
  number(v, p, e);
  if (typeof v === "number" && v <= 0) e.push(`${p}: must be positive`);
};
var nonnegative = (v, p, e) => {
  number(v, p, e);
  if (typeof v === "number" && v < 0) e.push(`${p}: must be nonnegative`);
};
var cohesion = (v, p, e) => {
  nonnegative(v, p, e);
  if (typeof v === "number" && (!Number.isInteger(v) || v > 8)) e.push(`${p}: expected an integer from 0 to 8`);
};
var integer = (v, p, e) => {
  positive(v, p, e);
  if (typeof v === "number" && !Number.isInteger(v)) e.push(`${p}: expected an integer`);
};
var wholeNumber = (v, p, e) => {
  number(v, p, e);
  if (typeof v === "number" && !Number.isInteger(v)) e.push(`${p}: expected an integer`);
};
var string = (v, p, e) => {
  if (typeof v !== "string" || !v.trim()) e.push(`${p}: expected a non-empty string`);
};
var array = (item, min = 0, max2 = Infinity) => (v, p, e) => {
  if (!Array.isArray(v)) {
    e.push(`${p}: expected an array`);
    return;
  }
  if (v.length < min || v.length > max2) e.push(`${p}: expected ${min}..${max2} items`);
  v.forEach((x2, i2) => item(x2, `${p}[${i2}]`, e));
};
var point = array(number, 2, 2);
var band = (v, p, e) => {
  point(v, p, e);
  if (Array.isArray(v) && v.length === 2 && v[0] >= v[1]) e.push(`${p}: start must be less than end`);
};
var object = (fields, optional = []) => (v, p, e) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    e.push(`${p}: expected an object`);
    return;
  }
  const record = v;
  for (const [key, check] of Object.entries(fields)) {
    if (record[key] === void 0 && optional.includes(key)) continue;
    check(record[key], `${p}.${key}`, e);
  }
};
var ellipseFields = { cx: number, cy: number, rx: positive, ry: positive };
var ellipse = object(ellipseFields);
var polygon = array(point, 3);
var line = array(point, 2);
var unit = (v, p, e) => {
  number(v, p, e);
  if (typeof v === "number" && (v < 0 || v > 1)) e.push(`${p}: must be between 0 and 1`);
};
var schema = (draft) => object({
  version: (v, p, e) => {
    if (v !== 1) e.push(`${p}: only version 1 is supported`);
  },
  image: object({ width: integer, height: integer }),
  head: object({
    ...ellipseFields,
    shiftX: number,
    shiftY: number,
    pivotX: number,
    pivotY: number,
    maxRoll: number,
    weightBand: band,
    turnBand: band,
    weightOutline: polygon,
    weightFeather: positive
  }, ["weightOutline", "weightFeather"]),
  body: object({
    pivotX: number,
    pivotY: number,
    maxRoll: number,
    breathBand: band,
    rollBand: band,
    chest: ellipse,
    shoulders: array(ellipse),
    hip: object({ shift: number, band })
  }, ["hip"]),
  face: object({
    nose: ellipse,
    mouth: ellipse,
    eyeA: ellipse,
    eyeB: ellipse,
    earL: ellipse,
    earR: ellipse,
    brow: object({ ...ellipseFields, band }),
    jaw: object({ ...ellipseFields, band })
  }),
  buns: object({ bunL: ellipse, bunR: ellipse }, ["bunL", "bunR"]),
  eyes: array(object({
    opening: polygon,
    roi: polygon,
    x0: number,
    x1: number,
    top: array(number, 24, 24),
    bot: array(number, 24, 24)
  }, draft ? ["x0", "x1", "top", "bot"] : []), 2, 2),
  mouth: object({
    cx: number,
    cy: number,
    angle: number,
    halfLen: positive,
    bow: number,
    area: object({ ...ellipseFields, angle: number })
  }),
  cheeks: array(point, 2, 2),
  strands: array(object({ name: string, nodes: line, sigma: positive, k: positive, max: positive })),
  accessories: array(object({
    name: string,
    pivot: point,
    tip: point,
    split: unit,
    box: array(wholeNumber, 4, 4),
    color: object({ redness: unit, minRed: number })
  })),
  hand: object({
    outline: polygon,
    jaw: line,
    jawRange: band,
    background: polygon,
    elbow: point,
    wrist: point,
    knuckle: point,
    contact: point,
    forearmShare: unit,
    armBand: band,
    wristBand: band,
    handBand: band,
    fingerXBand: band,
    fingerYBand: band,
    pinBand: band
  }),
  cloth: array(object({
    name: string,
    outline: polygon,
    waist: line,
    hem: line,
    columns: integer,
    rows: integer,
    stiffness: positive,
    damping: positive,
    max: positive,
    tierGain: positive,
    highModeDamping: positive,
    responseGain: positive,
    swing: positive,
    follow: unit,
    cohesion,
    wind: nonnegative,
    behind: (v, p, e) => {
      if (typeof v !== "boolean") e.push(`${p}: expected a boolean`);
    },
    parent: string,
    scale: positive,
    seams: array(line, 0, 64),
    tiers: array(line, 0, 8)
  }, ["tierGain", "highModeDamping", "seams", "tiers", "responseGain", "columns", "rows", "stiffness", "damping", "max", "swing", "follow", "cohesion", "wind", "behind", "parent", "scale"])),
  legs: object({
    spine: unit,
    bob: nonnegative,
    twist: nonnegative,
    pelvis: point,
    shift: nonnegative,
    tilt: nonnegative,
    bend: nonnegative,
    band,
    split: line,
    left: object({ hip: point, knee: point, ankle: point }),
    right: object({ hip: point, knee: point, ankle: point })
  }, ["spine", "bob", "twist"]),
  arms: object({
    swing: nonnegative,
    bend: nonnegative,
    inward: unit,
    left: object({ shoulder: point, elbow: point, wrist: point, split: line }),
    right: object({ shoulder: point, elbow: point, wrist: point, split: line })
  }, ["swing", "bend", "inward"]),
  mesh: object({
    baseCell: integer,
    fine: object({
      x0: wholeNumber,
      x1: wholeNumber,
      y0: wholeNumber,
      y1: wholeNumber,
      cell: integer
    }),
    handCell: integer,
    tasselCell: integer,
    eyeBallCell: integer,
    eyeCell: integer,
    spriteCell: integer,
    clothCell: integer
  }, ["clothCell"]),
  view: object({ padTop: number, padSide: number, gazeCenter: point, irisTravel: positive }, ["gazeCenter", "irisTravel"])
}, ["buns", "strands", "accessories", "hand", "cloth", "legs", "arms"]);
function validateRig(value, options = {}) {
  const errors = [];
  schema(options.draft ?? false)(value, "rig", errors);
  if (errors.length) return errors;
  const rig = value;
  rig.eyes.forEach((eye, i2) => {
    const curves = ["x0", "x1", "top", "bot"];
    if (options.draft && curves.every((key) => eye[key] === void 0)) return;
    if (curves.some((key) => eye[key] === void 0)) {
      errors.push(`rig.eyes[${i2}]: supply all x0/x1/top/bot fields or omit all in a draft`);
      return;
    }
    if (eye.x0 >= eye.x1) errors.push(`rig.eyes[${i2}].x1: must exceed x0`);
    if (eye.top.some((y, k) => y > eye.bot[k])) errors.push(`rig.eyes[${i2}].top: must not exceed bottom curve`);
  });
  if (rig.mesh.fine.x0 >= rig.mesh.fine.x1 || rig.mesh.fine.y0 >= rig.mesh.fine.y1)
    errors.push("rig.mesh.fine: rectangle must have positive area");
  if (rig.view.padTop <= -1 || rig.view.padTop >= 1 || rig.view.padSide <= -0.5)
    errors.push("rig.view: margins must leave a positive viewport");
  for (const [i2, strand] of (rig.strands ?? []).entries()) {
    if (strand.nodes.some((p, j) => j > 0 && p[0] === strand.nodes[j - 1][0] && p[1] === strand.nodes[j - 1][1]))
      errors.push(`rig.strands[${i2}].nodes: consecutive nodes must differ`);
  }
  for (const [i2, accessory] of (rig.accessories ?? []).entries()) {
    if (accessory.box[0] < 0 || accessory.box[1] < 0 || accessory.box[2] > rig.image.width || accessory.box[3] > rig.image.height)
      errors.push(`rig.accessories[${i2}].box: rectangle must stay inside the image`);
    if (accessory.split <= 0 || accessory.split >= 1) errors.push(`rig.accessories[${i2}].split: must be strictly between 0 and 1`);
    if (accessory.pivot.every((n, k) => n === accessory.tip[k])) errors.push(`rig.accessories[${i2}].tip: must differ from pivot`);
    if (accessory.box[0] >= accessory.box[2] || accessory.box[1] >= accessory.box[3]) errors.push(`rig.accessories[${i2}].box: rectangle must have positive area`);
  }
  const clothNames = /* @__PURE__ */ new Set();
  if (rig.legs) {
    if ((rig.legs.twist ?? 0) > 15) errors.push("rig.legs.twist: must be between 0 and 15 degrees");
    const legs = rig.legs;
    for (const side of ["left", "right"]) {
      const b = legs[side];
      if (!(legs.band[0] < b.hip[1] && b.hip[1] < b.knee[1] && b.knee[1] < b.ankle[1]))
        errors.push(`rig.legs.${side}: require band start < hip y < knee y < ankle y`);
    }
    if (legs.split.some((p, i2) => i2 > 0 && p[1] <= legs.split[i2 - 1][1]))
      errors.push("rig.legs.split: y coordinates must increase");
  }
  if (rig.arms) {
    if ((rig.arms.swing ?? 4) > 10) errors.push("rig.arms.swing: must be between 0 and 10 degrees");
    if ((rig.arms.bend ?? 6) > 12) errors.push("rig.arms.bend: must be between 0 and 12 degrees");
    for (const side of ["left", "right"]) {
      const arm = rig.arms[side], path = `rig.arms.${side}`;
      if (!(arm.shoulder[1] < arm.elbow[1] && arm.elbow[1] < arm.wrist[1]))
        errors.push(`${path}: require shoulder y < elbow y < wrist y`);
      for (const [key, points] of Object.entries({ shoulder: [arm.shoulder], elbow: [arm.elbow], wrist: [arm.wrist], split: arm.split })) {
        if (points.some(([x2, y]) => x2 < 0 || y < 0 || x2 >= rig.image.width || y >= rig.image.height))
          errors.push(`${path}.${key}: points must stay inside the image`);
      }
      if (arm.split.some((p, i2) => i2 > 0 && p[1] <= arm.split[i2 - 1][1])) {
        errors.push(`${path}.split: y coordinates must increase`);
      } else {
        const splitX = (y) => {
          let i2 = 0;
          while (i2 < arm.split.length - 2 && y > arm.split[i2 + 1][1]) i2++;
          const a = arm.split[i2], b = arm.split[i2 + 1];
          const t = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
          return a[0] + (b[0] - a[0]) * t;
        };
        if ([arm.elbow, arm.wrist].some(([x2, y]) => side === "left" ? splitX(y) <= x2 : splitX(y) >= x2))
          errors.push(`${path}.split: must lie on the body side of elbow and wrist`);
      }
    }
  }
  for (const [i2, cloth] of (rig.cloth ?? []).entries()) {
    if (!/^[A-Za-z0-9_-]+$/.test(cloth.name) || clothNames.has(cloth.name))
      errors.push(`rig.cloth[${i2}].name: must be a unique layer-safe name`);
    if (cloth.parent !== void 0 && !clothNames.has(cloth.parent))
      errors.push(`rig.cloth[${i2}].parent: must name an earlier cloth entry`);
    if ((cloth.columns ?? 2) < 2 || (cloth.rows ?? 2) < 2)
      errors.push(`rig.cloth[${i2}]: columns and rows must be at least 2`);
    if (cloth.seams?.length === 1) errors.push(`rig.cloth[${i2}].seams: at least two columns required`);
    if (cloth.seams?.length || cloth.tiers?.length) {
      if (cloth.seams?.some((s) => s.some((p, j) => j > 0 && p[1] <= s[j - 1][1]))) errors.push(`rig.cloth[${i2}].seams: y must increase from waist to hem`);
      try {
        clothGrid(cloth);
      } catch (error) {
        errors.push(`rig.cloth[${i2}]: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    clothNames.add(cloth.name);
  }
  return errors;
}
function parseRig(value) {
  const errors = validateRig(value);
  if (errors.length) throw new Error(`Invalid rig:
${errors.join("\n")}`);
  return structuredClone(value);
}

// packages/runtime/src/engine/head-outline.js
var sstep = (a, b, x2) => {
  const t = Math.min(1, Math.max(0, (x2 - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var DEFAULT_FEATHER = 16;
function createHeadSideFade(head) {
  const outline = head?.weightOutline;
  if (!Array.isArray(outline) || outline.length < 3) return null;
  const feather = Number.isFinite(head.weightFeather) && head.weightFeather > 0 ? head.weightFeather : DEFAULT_FEATHER;
  function outsideBy(x2, y) {
    let inside = false, best = Infinity;
    for (let i2 = 0, j = outline.length - 1; i2 < outline.length; j = i2++) {
      const [ax, ay] = outline[j], [bx, by] = outline[i2];
      if (ay > y !== by > y && x2 < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
      const vx = bx - ax, vy = by - ay;
      const u = Math.min(1, Math.max(0, ((x2 - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      best = Math.min(best, Math.hypot(x2 - ax - vx * u, y - ay - vy * u));
    }
    return inside ? 0 : best;
  }
  return (x2, y) => 1 - sstep(0, feather, outsideBy(x2, y));
}

// packages/runtime/src/engine/legs.js
var clamp = (x2, a, b) => Math.max(a, Math.min(b, x2));
var smooth = (a, b, x2) => {
  const t = clamp((x2 - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var rotate = (p, o, a) => {
  const x2 = p[0] - o[0], y = p[1] - o[1], c = Math.cos(a), s = Math.sin(a);
  return [o[0] + x2 * c - y * s, o[1] + x2 * s + y * c];
};
function boneMatrix(a, b, targetA, targetB) {
  const length = distance(a, b), targetLength = distance(targetA, targetB);
  const ux = (b[0] - a[0]) / length, uy = (b[1] - a[1]) / length;
  const vx = (targetB[0] - targetA[0]) / targetLength, vy = (targetB[1] - targetA[1]) / targetLength;
  const scale = targetLength / length;
  const m = [
    vx * scale * ux + vy * uy,
    vx * scale * uy - vy * ux,
    vy * scale * ux - vx * uy,
    vy * scale * uy + vx * ux
  ];
  return [...m, targetA[0] - m[0] * a[0] - m[1] * a[1], targetA[1] - m[2] * a[0] - m[3] * a[1]];
}
var transform = (p, m) => [m[0] * p[0] + m[1] * p[1] + m[4], m[2] * p[0] + m[3] * p[1] + m[5]];
var LEG_DEFAULTS = Object.freeze({ spine: 0.7, bob: 2, twist: 0 });
function createLegs(legs, body, head = null) {
  if (!legs) return null;
  const bones = [legs.left, legs.right].map((leg, i2) => {
    const projectedU = distance(leg.hip, leg.knee), projectedV = distance(leg.knee, leg.ankle);
    const depth2 = Math.min(projectedU, projectedV) * 0.05;
    const u = Math.hypot(projectedU, depth2), v = Math.hypot(projectedV, depth2);
    const dx = leg.ankle[0] - leg.hip[0], dy = leg.ankle[1] - leg.hip[1];
    const cross = dx * (leg.knee[1] - leg.hip[1]) - dy * (leg.knee[0] - leg.hip[0]);
    return { ...leg, u, v, depth: depth2, lateral: cross / Math.hypot(dx, dy), side: Math.sign(cross) || (i2 ? 1 : -1) };
  });
  const headSide = createHeadSideFade(head);
  const hasTwist = (legs.twist ?? 0) > 0, maxYaw = (legs.twist ?? 0) * Math.PI / 180;
  const pelvisRadius = Math.max(1, ...bones.map((b) => Math.abs(b.hip[0] - legs.pelvis[0]) * 1.35));
  const shoulderRadius = Math.max(body.chest.rx, ...body.shoulders.map((s) => Math.abs(s.cx - body.chest.cx) + s.rx));
  const yaw = [0, 0], yawVelocity = [0, 0];
  let yawAcceleration = 0;
  const yawOffset = (x2, center2, radius, angle) => {
    const dx = x2 - center2, front = Math.max(0, 1 - (dx / radius) ** 2);
    return dx * (Math.cos(angle) - 1) + radius * 0.75 * front * front * Math.sin(angle);
  };
  const drive = [0, 0, 0], velocity = [0, 0, 0];
  let bob = 0, bobVelocity = 0, lastWeight = 0, version = 0, previousVersion;
  function step(P, dt) {
    const ws2 = clamp(P.weightShift ?? 0, -1, 1);
    const time = Math.min(Math.max(dt, 0), 0.05);
    const previousYawVelocity = yawVelocity[0];
    const targetYaw = hasTwist ? maxYaw * clamp(0.4 * ws2 + (time ? 0.6 * Math.tanh((ws2 - lastWeight) / time) : 0), -1, 1) : 0;
    if (!time) {
      if (hasTwist) {
        yaw.fill(targetYaw);
        yawVelocity.fill(0);
        yawAcceleration = 0;
      }
      drive.fill(ws2);
      velocity.fill(0);
      bob = 0;
      bobVelocity = 0;
    } else {
      const targetBob = (legs.bob ?? LEG_DEFAULTS.bob) * Math.min(1, Math.abs(ws2 - lastWeight) / time / 1.5);
      const count2 = Math.ceil(time * 240), h = time / count2;
      for (let n = 0; n < count2; n++) {
        for (let i2 = 0; i2 < 3; i2++) {
          const target = i2 ? drive[i2 - 1] : ws2;
          velocity[i2] += (24 * 24 * (target - drive[i2]) - 2 * 0.9 * 24 * velocity[i2]) * h;
          drive[i2] += velocity[i2] * h;
        }
        if (hasTwist) for (let i2 = 0; i2 < 2; i2++) {
          const target = i2 ? yaw[0] : targetYaw;
          yawVelocity[i2] += (14 * 14 * (target - yaw[i2]) - 2 * 0.95 * 14 * yawVelocity[i2]) * h;
          yaw[i2] += yawVelocity[i2] * h;
        }
        bobVelocity += (24 * 24 * (targetBob - bob) - 2 * 0.9 * 24 * bobVelocity) * h;
        bob += bobVelocity * h;
      }
    }
    if (hasTwist && time) yawAcceleration = (yawVelocity[0] - previousYawVelocity) / time;
    lastWeight = ws2;
    version++;
  }
  const ankleY = Math.min(...bones.map((b) => b.ankle[1]));
  let previousShift, previousBody, cached;
  function frame2(P) {
    const ws2 = clamp(P.weightShift ?? 0, -1, 1), bx = clamp(P.bodyAngleX ?? 0, -10, 10);
    if (ws2 === previousShift && bx === previousBody && version === previousVersion) return cached;
    previousShift = ws2;
    previousBody = bx;
    previousVersion = version;
    const angle = -legs.tilt * ws2, shift = legs.shift * ws2 + bx / 10 * (body.hip?.shift ?? legs.shift);
    const pelvisYaw = hasTwist ? version ? yaw[0] : maxYaw * 0.4 * ws2 : 0;
    const shoulderYaw = hasTwist ? -(1 - (legs.spine ?? LEG_DEFAULTS.spine)) * (version ? yaw[1] : pelvisYaw) : 0;
    const pelvisPoint = (p) => {
      const q = rotate(p, legs.pelvis, angle);
      if (hasTwist) q[0] += yawOffset(p[0], legs.pelvis[0], pelvisRadius, pelvisYaw);
      q[0] += shift;
      return q;
    };
    const hips = bones.map((b) => pelvisPoint(b.hip));
    const lateral = bones.map((b, i2) => b.lateral + b.side * legs.bend * Math.max(0, i2 ? -ws2 : ws2) ** 2);
    const strength = ws2 * ws2 + (bx / 10) ** 2;
    const width = legs.bend ** 2 / Math.min(...bones.map((b) => b.u + b.v)) * strength;
    const positive2 = (x2) => (x2 + Math.hypot(x2, width)) / 2;
    let drop = bob + legs.bend ** 2 / Math.min(...bones.map((b) => b.u + b.v)) * ws2 * ws2;
    for (let i2 = 0; i2 < bones.length; i2++) {
      const b = bones[i2], h = hips[i2], dx = h[0] - b.ankle[0];
      const reach = Math.sqrt(Math.max(0, b.u * b.u - lateral[i2] ** 2)) + Math.sqrt(Math.max(0, b.v * b.v - lateral[i2] ** 2));
      const required = b.ankle[1] - Math.sqrt(Math.max(0, reach * reach - dx * dx)) - h[1];
      drop += positive2(required - drop);
    }
    const solved = bones.map((b, i2) => {
      const hip = [hips[i2][0], hips[i2][1] + drop], ankle = b.ankle;
      if (!ws2 && !bx && !bob && !pelvisYaw) return {
        hip: b.hip,
        knee: b.knee,
        ankle,
        hip3: [...b.hip, 0],
        knee3: [...b.knee, b.depth],
        ankle3: [...ankle, 0],
        upper: [1, 0, 0, 1, 0, 0],
        lower: [1, 0, 0, 1, 0, 0]
      };
      const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.hypot(dx, dy);
      const along = (b.u * b.u - b.v * b.v + d * d) / (2 * d);
      const height = Math.sqrt(Math.max(0, b.u * b.u - along * along));
      const knee = [
        hip[0] + dx / d * along - dy / d * lateral[i2],
        hip[1] + dy / d * along + dx / d * lateral[i2]
      ];
      const depth2 = Math.sqrt(Math.max(0, height * height - lateral[i2] ** 2));
      return {
        hip,
        knee,
        ankle,
        hip3: [...hip, 0],
        knee3: [...knee, depth2],
        ankle3: [...ankle, 0],
        upper: boneMatrix(b.hip, b.knee, hip, knee),
        lower: boneMatrix(b.knee, b.ankle, knee, ankle)
      };
    });
    cached = {
      ws: ws2,
      bx,
      angle,
      shift,
      drop,
      bones: solved,
      ...hasTwist && { twist: { pelvis: pelvisYaw, shoulder: shoulderYaw, head: 0, acceleration: yawAcceleration } },
      trunk: { spine: drive[0], chest: drive[1], head: drive[2], bob }
    };
    return cached;
  }
  function splitX(y) {
    const line2 = legs.split;
    let i2 = 0;
    while (i2 < line2.length - 2 && y > line2[i2 + 1][1]) i2++;
    const a = line2[i2], b = line2[i2 + 1], t = clamp((y - a[1]) / (b[1] - a[1]), 0, 1);
    return a[0] + (b[0] - a[0]) * t;
  }
  function weights(x2, y) {
    const right = y >= legs.split[0][1] ? Number(x2 >= splitX(y)) : smooth(splitX(y) - 4, splitX(y) + 4, x2);
    const perBone = bones.map((b) => ({
      leg: smooth(legs.band[0], b.hip[1], y),
      shin: smooth(b.knee[1] - 45, b.knee[1] + 45, y),
      pin: 1 - smooth(b.ankle[1] - 55, b.ankle[1], y)
    }));
    return headSide ? { right, perBone, headSide: headSide(x2, y) } : { right, perBone };
  }
  function apply(p, _x, y, w, P) {
    const F = frame2(P);
    if (!F.ws && !F.bx && !F.trunk.chest && !F.trunk.head && !bob && !F.twist?.pelvis && !F.twist?.shoulder) return;
    const pivot = [legs.pelvis[0] + F.shift, legs.pelvis[1] + F.drop];
    const upper = 1 - smooth(Math.min(body.chest.cy, legs.pelvis[1] - 1), legs.pelvis[1], y);
    const spineBlend = 1 - smooth(...legs.band, y);
    const rejection = legs.spine ?? LEG_DEFAULTS.spine;
    const shoulderAngle = legs.tilt * (1 - rejection) * F.trunk.chest;
    const chestShift = legs.shift * (1.12 * F.trunk.chest - F.ws) + Math.sin(shoulderAngle) * Math.max(0, legs.pelvis[1] - body.chest.cy);
    const bodyPoint = (point2) => {
      const q = rotate(point2, legs.pelvis, F.angle);
      q[0] += F.shift;
      q[1] += F.drop;
      const result = rotate(q, pivot, (shoulderAngle - F.angle) * spineBlend);
      result[0] += chestShift * upper;
      return result;
    };
    const counter = bodyPoint(p);
    const side = w.headSide ?? 1;
    if (head) {
      const weight = (1 - smooth(...head.weightBand, y)) * side;
      const center2 = bodyPoint([head.pivotX, head.pivotY]);
      const correction = -legs.tilt * (1 - rejection) * F.trunk.head * weight;
      const q = rotate(counter, center2, correction);
      counter[0] = q[0] + legs.shift * 1.12 * (F.trunk.head - F.trunk.chest) * weight;
      counter[1] = q[1];
    }
    if (hasTwist) {
      const waistY = body.chest.cy + Math.max(40, (legs.pelvis[1] - body.chest.cy) * 0.5);
      const blend = smooth(body.chest.cy, waistY, y);
      const angle = F.twist.shoulder + (F.twist.pelvis - F.twist.shoulder) * blend;
      const center2 = body.chest.cx + (legs.pelvis[0] - body.chest.cx) * blend;
      const radius = shoulderRadius + (pelvisRadius - shoulderRadius) * blend;
      const headRejection = !head ? 1 : side === 1 ? smooth(...head.weightBand, y) : 1 - (1 - smooth(...head.weightBand, y)) * side;
      counter[0] += yawOffset(_x, center2, radius, angle) * headRejection;
    }
    let dx = 0, dy = 0;
    bones.forEach((_b2, i2) => {
      const f = F.bones[i2], bw = w.perBone[i2];
      const thigh = transform(p, f.upper);
      const shin = transform(p, f.lower);
      const qx = thigh[0] + (shin[0] - thigh[0]) * bw.shin;
      const qy = thigh[1] + (shin[1] - thigh[1]) * bw.shin;
      const side2 = i2 ? w.right : 1 - w.right;
      dx += ((counter[0] - p[0]) * (1 - bw.leg) + (qx - p[0]) * bw.leg) * bw.pin * side2;
      dy += ((counter[1] - p[1]) * (1 - bw.leg) + (qy - p[1]) * bw.leg) * bw.pin * side2;
    });
    p[0] += dx;
    p[1] += dy;
  }
  function pin(y) {
    return 1 - smooth(ankleY - 55, ankleY, y);
  }
  return { frame: frame2, weights, apply, pin, step };
}

// packages/runtime/src/engine/arms.js
var clamp2 = (x2, a, b) => Math.max(a, Math.min(b, x2));
var finite = (x2, fallback = 0) => Number.isFinite(x2) ? x2 : fallback;
var smooth2 = (a, b, x2) => {
  const t = clamp2((x2 - a) / Math.max(1e-6, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var rotate2 = (p, o, a) => {
  const x2 = p[0] - o[0], y = p[1] - o[1], c = Math.cos(a), s = Math.sin(a);
  return [o[0] + x2 * c - y * s, o[1] + x2 * s + y * c];
};
var ARM_DEFAULTS = Object.freeze({ swing: 4, bend: 6, inward: 0.4 });
function createArms(arms, body, _legs = null) {
  if (!arms) return null;
  const swing = clamp2(finite(arms.swing, ARM_DEFAULTS.swing), 0, 10) * Math.PI / 180;
  const bend = clamp2(finite(arms.bend, ARM_DEFAULTS.bend), 0, 12) * Math.PI / 180;
  const inward = clamp2(finite(arms.inward, ARM_DEFAULTS.inward), 0, 1);
  const bones = [arms.left, arms.right];
  function splitX(line2, y) {
    let i2 = 0;
    while (i2 < line2.length - 2 && y > line2[i2 + 1][1]) i2++;
    const a = line2[i2], b = line2[i2 + 1];
    const t = clamp2((y - a[1]) / Math.max(1e-6, b[1] - a[1]), 0, 1);
    return a[0] + (b[0] - a[0]) * t;
  }
  function weights(x2, y) {
    return bones.map((b, i2) => {
      const upper = Math.max(1, b.elbow[1] - b.shoulder[1]);
      const lower = Math.max(1, b.wrist[1] - b.elbow[1]);
      const band2 = Math.max(1, Math.min(upper, lower, body.chest.ry) * 0.2);
      const boundary = splitX(b.split, y), outside = i2 ? x2 - boundary : boundary - x2;
      const hard = Number(outside >= 0), soft = smooth2(-band2, band2, outside);
      const gap = smooth2(b.split[0][1] - band2, b.split[0][1], y);
      const membership = soft + (hard - soft) * gap;
      return {
        arm: membership * smooth2(b.shoulder[1], b.shoulder[1] + upper * 0.55, y) * (1 - smooth2(b.split.at(-1)[1], b.split.at(-1)[1] + band2, y)),
        forearm: smooth2(b.elbow[1] - band2, b.elbow[1] + band2, y)
      };
    });
  }
  function frame2(P, move = (p) => [...p]) {
    return bones.map((b, i2) => {
      const side = i2 ? "R" : "L", sign = i2 ? -1 : 1;
      const value = clamp2(finite(P[`armSwing${side}`]), -1, 1);
      return {
        shoulder: move(b.shoulder),
        elbow: move(b.elbow),
        swing: sign * swing * value * (value < 0 ? inward : 1),
        // Flex inward; negative values never hyper-extend the elbow.
        bend: -sign * bend * clamp2(finite(P[`elbowBend${side}`]), 0, 1)
      };
    });
  }
  function apply(p, _x, _y, w, P, F = frame2(P)) {
    const original = [...p];
    F.forEach((b, i2) => {
      if (!w[i2].arm || !b.swing && !b.bend) return;
      const upper = b.swing ? rotate2(original, b.shoulder, b.swing) : original;
      const elbow = b.swing ? rotate2(b.elbow, b.shoulder, b.swing) : b.elbow;
      const lower = b.bend ? rotate2(upper, elbow, b.bend) : upper;
      p[0] += (upper[0] - original[0] + (lower[0] - upper[0]) * w[i2].forearm) * w[i2].arm;
      p[1] += (upper[1] - original[1] + (lower[1] - upper[1]) * w[i2].forearm) * w[i2].arm;
    });
  }
  return { weights, frame: frame2, apply };
}

// packages/runtime/src/engine/rig.js
var PARAMS = [
  { id: "angleX", label: "Face angle X", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleY", label: "Face angle Y", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleZ", label: "Face roll", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "bodyAngleX", label: "Body angle X", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "bodyAngleZ", label: "Body roll", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "breath", label: "Breath", min: 0, max: 1, def: 0, group: "Head and body" },
  { id: "eyeLOpen", label: "Left eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeROpen", label: "Right eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeSmile", label: "Eye smile", min: 0, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeX", label: "Gaze X", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeY", label: "Gaze Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browY", label: "Brow Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browAngle", label: "Brow angle", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "mouthOpen", label: "Mouth open", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "mouthForm", label: "Mouth form (i to o)", min: -1, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "blush", label: "Blush", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "armAngle", label: "Arm angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "handAngle", label: "Wrist angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "fingerTap", label: "Finger tap", min: 0, max: 1, def: 0, group: "Hand" },
  { id: "weightShift", label: "Weight shift", min: -1, max: 1, def: 0, group: "Legs" },
  ...["L", "R"].flatMap((side) => [
    { id: `armSwing${side}`, label: `Arm swing ${side}`, min: -1, max: 1, def: 0, group: "Arms" },
    { id: `elbowBend${side}`, label: `Elbow bend ${side}`, min: 0, max: 1, def: 0, group: "Arms" }
  ])
];
function createRig(rig) {
  const IMG = { w: rig.image.width, h: rig.image.height };
  const gaussian2 = (x2, y, a) => a ? Math.exp(-(((x2 - a.cx) / a.rx) ** 2 + ((y - a.cy) / a.ry) ** 2)) : 0;
  const EYE_N = 24;
  const EYES = rig.eyes;
  function sampled(arr, u) {
    const f = Math.min(1, Math.max(0, u)) * (EYE_N - 1), i2 = Math.min(Math.floor(f), EYE_N - 2), t = f - i2;
    return arr[i2] + (arr[i2 + 1] - arr[i2]) * t;
  }
  function eyeLidsRaw(e, u, open, smile) {
    u = Math.min(1, Math.max(0, u));
    const top = sampled(e.top, u), bot = sampled(e.bot, u);
    const b = 1 - open, hump = 4 * u * (1 - u);
    const H2 = sampled(e.bot, 0.5) - sampled(e.top, 0.5);
    const arc = e.top[0] + (e.top[EYE_N - 1] - e.top[0]) * u - 0.3 * H2 * hump;
    const closed = Math.max(top, bot + 1 + (arc - bot - 1) * smile);
    return [(closed - top) * Math.max(b, -0.07), b > 0 ? (closed - bot) * b * smile : 0];
  }
  const LID_TAPS = [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]], LID_STEP = 5;
  function eyeLids(e, x2, open, smile) {
    let du = 0, db = 0;
    for (const [k, w] of LID_TAPS) {
      const [a, c] = eyeLidsRaw(e, (x2 + k * LID_STEP - e.x0) / (e.x1 - e.x0), open, smile);
      du += a * w / 9;
      db += c * w / 9;
    }
    const u = Math.min(1, Math.max(0, (x2 - e.x0) / (e.x1 - e.x0)));
    const top = sampled(e.top, u), bot = sampled(e.bot, u);
    return { top, bot, b: 1 - open, lid: top + du, bc: bot + db };
  }
  function eyePartY(e, part, x2, y, open, smile) {
    const L = eyeLids(e, x2, open, smile);
    if (part === "lash") return L.lid - (L.top - y) * (1 - 0.3 * Math.min(1, Math.max(0, L.b)));
    if (part === "low") return y + (L.bc - L.bot);
    if (part === "crease") return y + (L.lid - L.top) * 0.22;
    return y;
  }
  function eyePartAlpha(part, open, smile) {
    const b = Math.min(1, Math.max(0, 1 - open));
    if (part === "low") return 1 - Math.min(1, b * smile * 1.2);
    if (part === "crease") return 1 - 0.45 * b;
    return 1;
  }
  const MOUTH = rig.mouth;
  const CHEEKS = rig.cheeks;
  const HEAD = rig.head;
  const BODY = rig.body;
  const LEGS = createLegs(rig.legs, BODY, HEAD);
  const ARMS = createArms(rig.arms, BODY, rig.legs);
  const sstep3 = (a, b, x2) => {
    const t = Math.min(1, Math.max(0, (x2 - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const sideFade = createHeadSideFade(HEAD) ?? (() => 1);
  function headWeight(x2, y) {
    return (1 - sstep3(...HEAD.weightBand, y)) * sideFade(x2, y);
  }
  function turnWeight(x2, y) {
    return (1 - sstep3(...HEAD.turnBand, y)) * sideFade(x2, y);
  }
  const STRANDS = rig.strands ?? [];
  function onPolyline(x2, y, nodes) {
    let best = Infinity, bt = 0;
    const n = nodes.length - 1;
    for (let i2 = 0; i2 < n; i2++) {
      const [ax, ay] = nodes[i2], [bx, by] = nodes[i2 + 1];
      const vx = bx - ax, vy = by - ay;
      const u = Math.min(1, Math.max(0, ((x2 - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
      const d = Math.hypot(x2 - ax - vx * u, y - ay - vy * u);
      if (d < best) {
        best = d;
        bt = (i2 + u) / n;
      }
    }
    return [best, bt];
  }
  function strandWeights(x2, y, hair) {
    if (hair < 0.02) return [];
    const hits = [];
    let sum = 0;
    STRANDS.forEach((s, i2) => {
      const [d, t] = onPolyline(x2, y, s.nodes);
      const g = Math.exp(-((d / s.sigma) ** 2));
      if (g < 0.02) return;
      hits.push([i2, g, t]);
      sum += g;
    });
    const norm = Math.max(1, sum);
    return hits.map(([i2, g, t]) => [i2, hair * g / norm * sstep3(0.04, 0.55, t), t]);
  }
  function baseWeights(x2, y, hair = 1) {
    return {
      head: headWeight(x2, y),
      turn: turnWeight(x2, y),
      strands: strandWeights(x2, y, hair),
      bunL: gaussian2(x2, y, rig.buns?.bunL),
      bunR: gaussian2(x2, y, rig.buns?.bunR),
      brow: gaussian2(x2, y, rig.face.brow) * (1 - sstep3(...rig.face.brow.band, y)),
      // chin below the mouth line drops a little when the mouth opens
      jaw: gaussian2(x2, y, rig.face.jaw) * sstep3(...rig.face.jaw.band, y),
      // per-feature depth for head turns (nose sticks out most, ears sit at the back)
      nose: gaussian2(x2, y, rig.face.nose),
      mouth: gaussian2(x2, y, rig.face.mouth),
      eyeA: gaussian2(x2, y, rig.face.eyeA),
      eyeB: gaussian2(x2, y, rig.face.eyeB),
      earR: gaussian2(x2, y, rig.face.earR),
      earL: gaussian2(x2, y, rig.face.earL),
      chest: gaussian2(x2, y, BODY.chest),
      breath: 1 - sstep3(...BODY.breathBand, y),
      shoulder: BODY.shoulders.reduce((sum, area) => sum + gaussian2(x2, y, area), 0),
      ...LEGS && { legs: LEGS.weights(x2, y) },
      ...ARMS && { arms: ARMS.weights(x2, y) }
    };
  }
  function turnOffset(x2, y, ax, ay) {
    const nx = (x2 - HEAD.cx) / HEAD.rx, ny = (y - HEAD.cy) / HEAD.ry;
    const t = 1 - nx * nx - ny * ny;
    if (t <= 0) return [0, 0];
    const d = sstep3(0, 0.84, t);
    return [ax * HEAD.shiftX * d, -ay * HEAD.shiftY * d];
  }
  function rotateAround(p, cx2, cy2, a) {
    const c = Math.cos(a), s = Math.sin(a), dx = p[0] - cx2, dy = p[1] - cy2;
    p[0] = cx2 + dx * c - dy * s;
    p[1] = cy2 + dx * s + dy * c;
  }
  function applyHead(p, w, P, wTurn = w) {
    const o = turnOffset(p[0], p[1], P.angleX / 30, P.angleY / 30);
    p[0] += o[0] * wTurn;
    p[1] += o[1] * wTurn;
    if (w <= 0) return;
    rotateAround(p, HEAD.pivotX, HEAD.pivotY, -P.angleZ / 30 * HEAD.maxRoll * w);
  }
  function applyBody(p, restY, P, chest = 0, breathW = 1, shoulder = 0, legWeights) {
    if (LEGS) LEGS.apply(p, p[0], restY, legWeights ?? LEGS.weights(p[0], restY), P);
    const plantedX = p[0], plantedY = p[1];
    const b = P.breath;
    p[1] -= b * (5 * breathW + 4 * shoulder);
    p[0] += (p[0] - BODY.chest.cx) * 0.012 * b * chest;
    const hip = BODY.hip;
    if (!LEGS) p[0] += P.bodyAngleX / 10 * (hip ? hip.shift * (1 - sstep3(...hip.band, restY)) : 7 + 9 * chest);
    rotateAround(p, BODY.pivotX, BODY.pivotY, -P.bodyAngleZ / 10 * BODY.maxRoll * (1 - sstep3(...BODY.rollBand, restY)));
    if (LEGS) {
      const pin = LEGS.pin(restY);
      p[0] = plantedX + (p[0] - plantedX) * pin;
      p[1] = plantedY + (p[1] - plantedY) * pin;
    }
  }
  let armKey, armFrame;
  function updateArmFrame(P) {
    const legFrame = LEGS?.frame(P);
    if (armKey && armKey[0] === P.angleX && armKey[1] === P.angleY && armKey[2] === P.angleZ && armKey[3] === P.bodyAngleX && armKey[4] === P.bodyAngleZ && armKey[5] === P.breath && armKey[6] === P.armSwingL && armKey[7] === P.armSwingR && armKey[8] === P.elbowBendL && armKey[9] === P.elbowBendR && armKey[10] === legFrame) return;
    armKey = [
      P.angleX,
      P.angleY,
      P.angleZ,
      P.bodyAngleX,
      P.bodyAngleZ,
      P.breath,
      P.armSwingL,
      P.armSwingR,
      P.elbowBendL,
      P.elbowBendR,
      legFrame
    ];
    armFrame = ARMS.frame(P, (point2) => {
      const q = [0.5, 0.5], a = baseWeights(point2[0], point2[1], 0);
      q[0] = point2[0];
      q[1] = point2[1];
      applyHead(q, a.head, P, a.turn);
      applyBody(q, point2[1], P, a.chest, a.breath, a.shoulder, a.legs);
      return q;
    });
  }
  function deformBase(x2, y, w, P, phys, out) {
    const p = out;
    p[0] = x2;
    p[1] = y;
    if (LEGS && !LEGS.pin(y)) return p;
    const g = phys.gain;
    for (const [i2, wi, t] of w.strands) {
      const o = phys.strands?.[i2];
      if (!o) continue;
      const f = t * 3, k = Math.min(2, Math.floor(f)), u = f - k;
      p[0] += (o[k][0] + (o[k + 1][0] - o[k][0]) * u) * wi * g;
      p[1] += (o[k][1] + (o[k + 1][1] - o[k][1]) * u) * wi * g;
    }
    p[0] += (phys.bunL[0] * w.bunL + phys.bunR[0] * w.bunR) * g;
    p[1] += (phys.bunL[1] * w.bunL + phys.bunR[1] * w.bunR) * g;
    p[1] -= P.browY * 7 * w.brow;
    if (w.brow > 0.01) {
      const a = P.browAngle * 0.12 * w.brow;
      p[1] += (x2 - rig.face.brow.cx) * Math.sin(a);
    }
    p[1] += P.mouthOpen * 3.5 * w.jaw;
    const ax = P.angleX / 30, ay = P.angleY / 30;
    p[0] += ax * (8 * w.nose + 5 * w.mouth) + (x2 - rig.face.eyeA.cx) * 0.12 * ax * w.eyeA - (x2 - rig.face.eyeB.cx) * 0.12 * ax * w.eyeB - ax * 9 * w.earR + ax * 4 * w.earL - ax * 10 * (w.bunL + w.bunR);
    p[1] -= ay * (6 * w.nose + 3 * w.mouth);
    p[1] += (y - rig.face.eyeA.cy) * -0.06 * Math.abs(ay) * w.eyeA + (y - rig.face.eyeB.cy) * -0.06 * Math.abs(ay) * w.eyeB;
    applyHead(p, w.head, P, w.turn);
    applyBody(p, y, P, w.chest, w.breath, w.shoulder, w.legs);
    if (ARMS && w.arms.some((a) => a.arm > 0)) {
      updateArmFrame(P);
      ARMS.apply(p, x2, y, w.arms, P, armFrame);
    }
    return p;
  }
  const H = rig.hand;
  const ELBOW = H?.elbow ?? [0, 0], WRIST = H?.wrist ?? [0, 0];
  const KNUCKLE = H?.knuckle ?? [0, 0], CONTACT = H?.contact ?? [0, 0];
  const FOREARM_SHARE = H?.forearmShare ?? 0;
  function handWeights(x2, y) {
    if (!H) return { arm: 0, wrist: 0, hand: 0, finger: 0, pinBottom: 0 };
    return {
      arm: 1 - sstep3(...H.armBand, y),
      wrist: 1 - sstep3(...H.wristBand, y),
      hand: 1 - sstep3(...H.handBand, y),
      finger: sstep3(...H.fingerXBand, x2) * (1 - sstep3(...H.fingerYBand, y)),
      pinBottom: sstep3(...H.pinBand, y)
    };
  }
  const rot = (p, o, c, s) => {
    const dx = p[0] - o[0], dy = p[1] - o[1];
    return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c];
  };
  const angleOf = (v) => Math.atan2(v[1], v[0]);
  function handFrame(P) {
    const c = [...CONTACT];
    applyHead(c, headWeight(...CONTACT), P, turnWeight(...CONTACT));
    applyBody(c, CONTACT[1], P, 0, 1, 0);
    const e = [...ELBOW];
    applyBody(e, ELBOW[1], P, 0, 0, 0);
    const full = angleOf([c[0] - e[0], c[1] - e[1]]) - angleOf([CONTACT[0] - ELBOW[0], CONTACT[1] - ELBOW[1]]);
    const a = full * FOREARM_SHARE;
    const ca = Math.cos(a), sa = Math.sin(a);
    const tr = (p) => {
      const q = rot(p, ELBOW, ca, sa);
      return [q[0] + e[0] - ELBOW[0], q[1] + e[1] - ELBOW[1]];
    };
    const w = tr(WRIST), c1 = tr(CONTACT);
    const b = angleOf([c[0] - w[0], c[1] - w[1]]) - angleOf([c1[0] - w[0], c1[1] - w[1]]);
    const k = Math.min(1.03, Math.max(0.97, Math.hypot(c[0] - w[0], c[1] - w[1]) / Math.hypot(c1[0] - w[0], c1[1] - w[1])));
    return { tr, w, b, k };
  }
  function deformHand(x2, y, w, P, F, out) {
    let p = [x2, y];
    p = rot(p, KNUCKLE, Math.cos(P.fingerTap * 0.07 * w.finger), Math.sin(P.fingerTap * 0.07 * w.finger));
    const ha = -P.handAngle / 10 * 0.045 * w.wrist, aa = -P.armAngle / 10 * 0.015 * w.arm;
    p = rot(p, WRIST, Math.cos(ha), Math.sin(ha));
    p = rot(p, ELBOW, Math.cos(aa), Math.sin(aa));
    p = F.tr(p);
    const bw = F.b * w.hand, kw = 1 + (F.k - 1) * w.hand;
    p = rot(p, F.w, Math.cos(bw) * kw, Math.sin(bw) * kw);
    p[1] += (y - p[1]) * w.pinBottom;
    out[0] = p[0];
    out[1] = p[1];
    return out;
  }
  const TASSELS = rig.accessories ?? [];
  function tasselAnchor(t, P, phys, out) {
    const w = baseWeights(t.pivot[0], t.pivot[1]);
    return deformBase(t.pivot[0], t.pivot[1], w, P, phys, out);
  }
  return { legs: LEGS, stepBody: (P, dt) => LEGS?.step(P, dt), IMG, EYES, MOUTH, CHEEKS, STRANDS, TASSELS, headWeight, turnWeight, baseWeights, deformBase, applyHead, applyBody, handWeights, handFrame, deformHand, eyePartY, eyePartAlpha, tasselAnchor };
}

// packages/runtime/src/lighting/normals.ts
function silhouetteDistance(alpha, width, height, cropped = false) {
  const boundary = cropped ? Math.max(width, height) * 2 : 1;
  const d = new Float32Array(alpha.length), diagonal = Math.SQRT2;
  for (let y = 0; y < height; y++) for (let x2 = 0; x2 < width; x2++) {
    const i2 = y * width + x2;
    if (alpha[i2] <= 3) continue;
    d[i2] = Math.min(
      x2 ? d[i2 - 1] + 1 : boundary,
      y ? d[i2 - width] + 1 : boundary,
      x2 && y ? d[i2 - width - 1] + diagonal : boundary,
      y && x2 + 1 < width ? d[i2 - width + 1] + diagonal : boundary
    );
  }
  for (let y = height - 1; y >= 0; y--) for (let x2 = width - 1; x2 >= 0; x2--) {
    const i2 = y * width + x2;
    if (!alpha[i2] || alpha[i2] <= 3) continue;
    d[i2] = Math.min(
      d[i2],
      x2 + 1 < width ? d[i2 + 1] + 1 : boundary,
      y + 1 < height ? d[i2 + width] + 1 : boundary,
      x2 && y + 1 < height ? d[i2 + width - 1] + diagonal : boundary,
      x2 + 1 < width && y + 1 < height ? d[i2 + width + 1] + diagonal : boundary
    );
  }
  return d;
}
function gaussian(x2, y, e) {
  return Math.exp(-(((x2 - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2));
}
function rigHeight(x2, y, rig) {
  const r2 = ((x2 - rig.head.cx) / rig.head.rx) ** 2 + ((y - rig.head.cy) / rig.head.ry) ** 2;
  let h = rig.head.rx * 0.8 * Math.sqrt(Math.max(0, 1 - r2)) + rig.body.chest.rx * 0.23 * gaussian(x2, y, rig.body.chest);
  h += rig.face.nose.rx * 0.2 * gaussian(x2, y, rig.face.nose);
  for (const [cx2, cy2] of rig.cheeks) h += rig.head.rx * 0.012 * gaussian(x2, y, { cx: cx2, cy: cy2, rx: rig.head.rx * 0.3, ry: rig.head.ry * 0.16 });
  return h;
}
function boxBlur(src, width, height, radius) {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  const pass = (input, output2, length, lines, step, stride) => {
    for (let line2 = 0; line2 < lines; line2++) {
      const start = line2 * stride;
      let sum = 0, count2 = 0;
      for (let k = 0; k < Math.min(radius, length - 1) + 1; k++) {
        sum += input[start + k * step];
        count2++;
      }
      for (let i2 = 0; i2 < length; i2++) {
        output2[start + i2 * step] = sum / count2;
        const add = i2 + radius + 1, remove = i2 - radius;
        if (add < length) {
          sum += input[start + add * step];
          count2++;
        }
        if (remove >= 0) {
          sum -= input[start + remove * step];
          count2--;
        }
      }
    }
  };
  pass(src, tmp, width, height, 1, width);
  pass(tmp, out, height, width, width, 1);
  return out;
}
function detailGradient(luminance, alpha, width, height) {
  const fine = boxBlur(luminance, width, height, 1), coarse = boxBlur(luminance, width, height, 6);
  const relief = new Float32Array(luminance.length);
  for (let i2 = 0; i2 < relief.length; i2++) relief[i2] = alpha[i2] > 128 ? fine[i2] - coarse[i2] : 0;
  const gradient = new Float32Array(luminance.length * 2);
  const at = (x2, y) => relief[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x2))];
  for (let y = 0; y < height; y++) for (let x2 = 0; x2 < width; x2++) {
    const i2 = y * width + x2;
    if (alpha[i2] <= 128) continue;
    gradient[2 * i2] = Math.max(-1, Math.min(1, -(at(x2 + 1, y) - at(x2 - 1, y)) * 4));
    gradient[2 * i2 + 1] = Math.max(-1, Math.min(1, -(at(x2, y + 1) - at(x2, y - 1)) * 4));
  }
  return gradient;
}
function generateNormals(alpha, width, height, rect, rig, inflate = true, luminance) {
  const cropped = !!rig && rect[0] === 0 && rect[1] === 0 && rect[2] === rig.image.width && rect[3] === rig.image.height;
  const distances = silhouetteDistance(alpha, width, height, cropped), heights = new Float32Array(alpha.length);
  const dx = rect[2] / width, dy = rect[3] / height, unit2 = Math.min(dx, dy);
  const depth2 = Math.min(rect[2], rect[3]) * 0.08;
  for (let y = 0; y < height; y++) for (let x2 = 0; x2 < width; x2++) {
    const i2 = y * width + x2;
    heights[i2] = (inflate ? Math.sqrt(distances[i2] * unit2 * depth2) * 0.55 : 0) + (rig ? rigHeight(rect[0] + (x2 + 0.5) * dx, rect[1] + (y + 0.5) * dy, rig) : 0);
  }
  const radius = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  heights.set(boxBlur(boxBlur(heights, width, height, radius), width, height, radius));
  const detail = luminance ? detailGradient(luminance, alpha, width, height) : null;
  const normals = new Uint8Array(width * height * 4);
  const sample = (x2, y) => heights[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x2))];
  for (let y = 0; y < height; y++) for (let x2 = 0; x2 < width; x2++) {
    const nx = -(sample(x2 + 2, y) - sample(x2 - 2, y)) / (4 * dx), ny = -(sample(x2, y + 2) - sample(x2, y - 2)) / (4 * dy);
    const len = Math.hypot(nx, ny, 1), i2 = (y * width + x2) * 4, j = y * width + x2;
    normals[i2] = Math.round((nx / len * 0.5 + 0.5) * 255);
    normals[i2 + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
    normals[i2 + 2] = Math.round(((detail?.[2 * j] ?? 0) * 0.5 + 0.5) * 255);
    normals[i2 + 3] = Math.round(((detail?.[2 * j + 1] ?? 0) * 0.5 + 0.5) * 255);
  }
  return normals;
}
var cache = /* @__PURE__ */ new WeakMap();
function layerNormals(image, rect, rig, inflate) {
  const key = JSON.stringify([rect, rig.head, rig.body.chest, rig.face.nose, rig.cheeks, inflate]);
  const cached = cache.get(image);
  if (cached?.key === key) return { ...cached, computed: false, ms: 0 };
  const start = performance.now(), scale = Math.min(1, 512 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data, alpha = new Uint8Array(width * height);
  const luminance = new Float32Array(width * height);
  for (let i2 = 0; i2 < alpha.length; i2++) {
    alpha[i2] = pixels[4 * i2 + 3];
    luminance[i2] = (0.2126 * pixels[4 * i2] + 0.7152 * pixels[4 * i2 + 1] + 0.0722 * pixels[4 * i2 + 2]) / 255;
  }
  const result = { key, data: generateNormals(alpha, width, height, rect, rig, inflate, inflate ? luminance : void 0), width, height };
  cache.set(image, result);
  return { ...result, computed: true, ms: performance.now() - start };
}

// packages/runtime/src/lighting/settings.ts
var DEFAULT_LIGHTING = Object.freeze({
  enabled: false,
  x: 0.2,
  y: 0.2,
  z: 0.45,
  color: 16777215,
  strength: 0.8,
  intensity: 0.8,
  ambient: 0.4,
  mode: "soft",
  shadow: false,
  reach: 1.2,
  ambientColor: 15659256,
  softness: 0.45,
  specular: 0.12,
  rim: 0.3,
  detail: 0.4
});
var ranges = {
  x: [0, 1],
  y: [0, 1],
  z: [0.1, 2],
  color: [0, 16777215],
  strength: [0, 1],
  intensity: [0, 2],
  ambient: [0, 1],
  reach: [0.2, 3],
  ambientColor: [0, 16777215],
  softness: [0, 1],
  specular: [0, 1],
  rim: [0, 1],
  detail: [0, 1]
};
var colors = /* @__PURE__ */ new Set(["color", "ambientColor"]);
function parseLighting(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const data = input;
  if (Object.keys(data).length !== Object.keys(DEFAULT_LIGHTING).length || Object.keys(data).some((k) => !(k in DEFAULT_LIGHTING))) return null;
  if (![true, false].includes(data.enabled) || ![true, false].includes(data.shadow) || !["soft", "cel"].includes(data.mode)) return null;
  const result = { ...DEFAULT_LIGHTING, enabled: data.enabled, shadow: data.shadow, mode: data.mode };
  for (const key of Object.keys(ranges)) {
    const value = data[key], [min, max2] = ranges[key];
    if (typeof value !== "number" || !Number.isFinite(value) || colors.has(key) && !Number.isInteger(value)) return null;
    result[key] = Math.max(min, Math.min(max2, value));
  }
  return result;
}
function colorHex(color) {
  return `#${color.toString(16).padStart(6, "0")}`;
}

// packages/runtime/src/lighting/shading.ts
var TERMINATOR = -0.1;
var DETAIL_SCALE = 0.9;
var SHADOW_SATURATION = 1;
var MAX_IRRADIANCE = 1.06;
function shadowOffset(x2, y) {
  return [(0.5 - x2) * 0.12, (0.5 - y) * 0.12];
}
function headRotation(angleX, angleY, angleZ, maxRoll) {
  const yaw = angleX * Math.PI / 180, pitch2 = angleY * Math.PI / 180, roll = -angleZ / 30 * maxRoll;
  const cy2 = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch2), sp = Math.sin(pitch2), cr = Math.cos(roll), sr = Math.sin(roll);
  return [
    cr * cy2,
    sr * cy2,
    -sy,
    cr * sy * sp - sr * cp,
    sr * sy * sp + cr * cp,
    cy2 * sp,
    cr * sy * cp + sr * sp,
    sr * sy * cp - cr * sp,
    cy2 * cp
  ];
}

// packages/runtime/src/lighting/shadow.js
var DropShadow = class {
  constructor(gl, compile) {
    this.gl = gl;
    this.program = compile(gl, `#version 300 es
      out vec2 vUv;
      void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`, `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D uTex; uniform vec2 uStep; uniform vec2 uShift; uniform int uPass;
      float alphaAt(vec2 p) { if (any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1)))) return 0.0; return texture(uTex, p).a; }
      void main() {
        if (uPass == 2) { o = texture(uTex, vUv); return; }
        vec2 p = vUv - uShift;
        float a = alphaAt(p) * 0.227027;
        a += (alphaAt(p + uStep * 1.384615) + alphaAt(p - uStep * 1.384615)) * 0.316216;
        a += (alphaAt(p + uStep * 3.230769) + alphaAt(p - uStep * 3.230769)) * 0.070270;
        o = uPass == 0 ? vec4(0, 0, 0, a) : vec4(vec3(0.035, 0.045, 0.065) * a * 0.28, a * 0.28);
      }`);
    this.vao = gl.createVertexArray();
    this.targets = [];
  }
  target(w, h) {
    const gl = this.gl, texture = gl.createTexture(), framebuffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Shadow framebuffer unavailable");
    return { texture, framebuffer };
  }
  begin(w, h) {
    const gl = this.gl;
    if (this.width !== w || this.height !== h) {
      this.clearTargets();
      this.width = w;
      this.height = h;
      this.targets = [this.target(w, h), this.target(Math.ceil(w / 2), Math.ceil(h / 2))];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[0].framebuffer);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  composite(light) {
    const gl = this.gl, { prog, u } = this.program, w = this.width, h = this.height;
    gl.useProgram(prog);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uTex, 0);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[1].framebuffer);
    gl.viewport(0, 0, Math.ceil(w / 2), Math.ceil(h / 2));
    gl.bindTexture(gl.TEXTURE_2D, this.targets[0].texture);
    gl.uniform1i(u.uPass, 0);
    gl.uniform2f(u.uShift, 0, 0);
    gl.uniform2f(u.uStep, 3 / w, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, this.targets[1].texture);
    const offset = shadowOffset(light.x, light.y);
    gl.uniform1i(u.uPass, 1);
    gl.uniform2f(u.uShift, offset[0], -offset[1]);
    gl.uniform2f(u.uStep, 0, 3 / h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, this.targets[0].texture);
    gl.uniform1i(u.uPass, 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  clearTargets() {
    for (const t of this.targets) {
      this.gl.deleteTexture(t.texture);
      this.gl.deleteFramebuffer(t.framebuffer);
    }
    this.targets = [];
  }
  destroy() {
    this.clearTargets();
    this.gl.deleteProgram(this.program.prog);
    this.gl.deleteVertexArray(this.vao);
  }
};

// packages/runtime/src/engine/view.js
function parseViewport(value) {
  if (value === null || value === void 0) return null;
  if (typeof value !== "object") throw new Error("viewport must be an object with scale, x and y, or null");
  const { scale, x: x2, y } = (
    /** @type {Record<string, unknown>} */
    value
  );
  if (typeof scale !== "number" || !Number.isFinite(scale) || scale <= 0) throw new Error("viewport.scale must be a positive finite number");
  if (typeof x2 !== "number" || !Number.isFinite(x2) || typeof y !== "number" || !Number.isFinite(y)) throw new Error("viewport.x and viewport.y must be finite numbers");
  return { scale, x: x2, y };
}
function viewTransform(w, h, cssWidth, img, pad2, fit, viewport) {
  if (viewport) {
    const k = cssWidth > 0 ? w / cssWidth : 1;
    const s2 = viewport.scale * k;
    return { s: s2, ox: -viewport.x * s2, oy: -viewport.y * s2 };
  }
  const s = (fit === "cover" ? Math.max : Math.min)(w / (img.w * (1 + 2 * pad2.side)), h / (img.h * (1 + pad2.top)));
  const ox = (w - img.w * s) / 2, oy = (h - img.h * s) / (fit === "cover" ? 2 : 1);
  return { s, ox, oy };
}

// packages/runtime/src/engine/renderer.js
function createRenderer(engine, rig) {
  const { IMG, EYES, MOUTH, CHEEKS } = engine;
  const VS = `#version 300 es
  in vec2 aPos; in vec2 aUv;
  uniform vec2 uScale; uniform vec2 uOffset;
  out vec2 vUv;
  void main() { vUv = aUv; gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex;
  uniform vec4 uRect;        // layer rect in source px
  uniform int uFace;
  uniform float uAlpha;
  uniform vec4 uEyeBox[2];   // x0, x1, -, -
  uniform float uEyeTop[48]; // 2 eyes x EYE_N samples
  uniform float uEyeBot[48];
  uniform vec4 uEyeState[2]; // open, smile, ballX(px), ballY(px)
  uniform vec4 uMouth;       // cx, cy, angle, halfLen
  uniform vec4 uMouthState;  // open, form, bow, -
  uniform vec4 uCheeks;      // x0, y0, x1, y1
  uniform float uCheek;

  const int EYE_N = 24;
  float crv(int e, bool top, float u) {
    float f = clamp(u, 0.0, 1.0) * float(EYE_N - 1);
    int i = min(int(floor(f)), EYE_N - 2);
    float t = f - float(i);
    int k = e * EYE_N + i;
    return top ? mix(uEyeTop[k], uEyeTop[k + 1], t) : mix(uEyeBot[k], uEyeBot[k + 1], t);
  }

  // Upper lid line and lower lid line of eye e at column u, for the current open/smile state.
  // Must match eyeLids() in rig.js, which moves the lash meshes to the same lines.
  // Must match eyeLidsRaw() / eyeLids() in rig.js.
  vec2 eyeLidsRaw(int e, float u) {
    u = clamp(u, 0.0, 1.0);
    vec4 st = uEyeState[e];
    float top = crv(e, true, u), bot = crv(e, false, u);
    float b = 1.0 - st.x, smile = st.y, hump = 4.0 * u * (1.0 - u);
    float H = crv(e, false, 0.5) - crv(e, true, 0.5);
    float arc = mix(uEyeTop[e * EYE_N], uEyeTop[e * EYE_N + EYE_N - 1], u) - 0.3 * H * hump;
    float closed = max(top, bot + 1.0 + (arc - bot - 1.0) * smile);
    return vec2((closed - top) * max(b, -0.07), b > 0.0 ? (closed - bot) * b * smile : 0.0);
  }

  vec2 eyeLids(int e, float u, float top, float bot) {
    vec4 box = uEyeBox[e];
    float du = 5.0 / (box.y - box.x);
    vec2 raw = eyeLidsRaw(e, u);
    vec2 d = (eyeLidsRaw(e, u - 2.0 * du) + 2.0 * eyeLidsRaw(e, u - du) + 3.0 * raw
            + 2.0 * eyeLidsRaw(e, u + du) + eyeLidsRaw(e, u + 2.0 * du)) / 9.0;
    // for hiding the ball take whichever closes more: the smoothed lash can sit a little
    // above the raw lid near the corners, and the gap must show lid skin, not eye white
    return vec2(top + max(d.x, raw.x), bot + min(d.y, raw.y));
  }

  vec4 texAt(vec2 p) { vec2 uv=(p-uRect.xy)/uRect.zw; vec2 size=vec2(textureSize(uTex,0)); vec2 px=uv*size-0.5; vec2 f=fract(px); float amount=0.65*(1.0-smoothstep(0.5,1.05,max(fwidth(px.x),fwidth(px.y)))); uv+=amount*(smoothstep(vec2(0.0),vec2(1.0),f)-f)/size; return texture(uTex, uv, -0.38); }

  // Half-eye sprites share the open eye's rig curves. Use the middle of that
  // opening for gaze, tapering travel near the painted lids and corners.
  vec2 halfEyeUv(int e, vec2 p) {
    vec2 gaze = uEyeState[e].zw;
    vec2 box = uEyeBox[e].xy;
    float span = box.y - box.x;
    float u = (p.x - box.x) / span;
    if (all(equal(gaze, vec2(0.0))) || u <= 0.0 || u >= 1.0) return vUv;
    float top = crv(e, true, u), bottom = crv(e, false, u);
    float height = bottom - top;
    if (height < 2.0) return vUv;
    float v = (p.y - top) / height;
    float w = smoothstep(0.18, 0.34, v) * (1.0 - smoothstep(0.70, 0.85, v))
            * smoothstep(0.0, 0.23, min(u, 1.0 - u));
    if (w == 0.0) return vUv;
    float x = p.x - clamp(gaze.x * 0.8, -0.08 * span, 0.08 * span) * w;
    float sourceU = (x - box.x) / span;
    float dy = clamp(gaze.y / height, -0.05, 0.05) * w;
    float y = mix(crv(e, true, sourceU), crv(e, false, sourceU), v - dy);
    return (vec2(x, y) - uRect.xy) / uRect.zw;
  }

  // Eye white + iris layer: shown only between the lids (the lids cover it, it never squashes);
  // the iris slides inside the opening for the gaze.
  vec4 eyeBall(int e, vec2 p) {
    vec4 box = uEyeBox[e]; vec4 st = uEyeState[e];
    float u = clamp((p.x - box.x) / (box.y - box.x), 0.0, 1.0);
    float top = crv(e, true, u), bot = crv(e, false, u);
    vec2 lids = eyeLids(e, u, top, bot);
    float v = clamp((p.y - top) / max(bot - top, 1.0), 0.0, 1.0);
    float w = sqrt(4.0 * u * (1.0 - u)) * sqrt(4.0 * v * (1.0 - v));
    vec4 c = texAt(p - vec2(st.z, st.w) * w);
      // the lash covers ~2px of the ball's upper edge, so the cut can sit under it (no seam)
    return c * smoothstep(lids.x - 1.0, lids.x + 0.5, p.y) * (1.0 - smoothstep(lids.y - 0.9, lids.y + 0.6, p.y));
  }

  vec4 mouth(vec2 p, vec4 base) {
    float open = uMouthState.x;
    if (open < 0.01) return base;
    vec2 d = vec2(cos(uMouth.z), sin(uMouth.z)), n = vec2(-d.y, d.x);
    vec2 r = p - uMouth.xy;
    float s = dot(r, d) / uMouth.w, t = dot(r, n);
    float form = uMouthState.y;                       // -1 wide "i" .. +1 round "o"
    float wf = mix(0.78, 0.46, clamp(form * 0.5 + 0.5, 0.0, 1.0));
    float k = 1.0 - (s / wf) * (s / wf);
    if (k <= 0.0) return base;
    float line = uMouthState.z * (1.0 - s * s);
    float hk = pow(k, mix(0.55, 0.85, clamp(form, 0.0, 1.0)));
    float H = mix(20.0, 26.0, clamp(form, 0.0, 1.0));
    float up = line - 0.6 - open * 2.5 * hk;
    float lo = line + open * H * hk;
    float cov = smoothstep(-0.7, 0.7, t - up) * smoothstep(-0.7, 0.7, lo - t);
    if (cov <= 0.0) return base;
    float tv = clamp((t - up) / max(lo - up, 1.0), 0.0, 1.0);
    vec3 col = mix(vec3(0.24, 0.05, 0.08), vec3(0.48, 0.15, 0.19), tv);
    float tongue = smoothstep(0.5, 0.78, tv) * (1.0 - smoothstep(0.45, 0.8, abs(s) / wf));
    col = mix(col, vec3(0.86, 0.44, 0.47), tongue * 0.9);
    float teeth = (1.0 - smoothstep(0.12, 0.22, tv)) * smoothstep(0.25, 0.45, open) * (1.0 - smoothstep(0.55, 0.85, abs(s) / wf));
    col = mix(col, vec3(0.99, 0.96, 0.94), teeth);
    float rim = 1.0 - smoothstep(0.6, 1.8, lo - t);
    col = mix(col, vec3(0.36, 0.09, 0.11), rim * 0.85);
    return vec4(mix(base.rgb, col, cov), 1.0);
  }

  void main() {
    vec2 p = uRect.xy + vUv * uRect.zw;
    vec2 materialUv = vUv;
    vec4 c;
    if (uFace == 1) {
      c = mouth(p, texAt(p));
      float blush = exp(-dot((p - uCheeks.xy) / vec2(48.0, 22.0), (p - uCheeks.xy) / vec2(48.0, 22.0)))
                  + exp(-dot((p - uCheeks.zw) / vec2(40.0, 20.0), (p - uCheeks.zw) / vec2(40.0, 20.0)));
      c.rgb = mix(c.rgb, c.rgb * vec3(1.0, 0.62, 0.64) , clamp(blush * uCheek * 0.55, 0.0, 1.0) * c.a);
    } else if (uFace >= 4) {
      materialUv = halfEyeUv(uFace - 4, p);
      c = texture(uTex, materialUv);
    } else if (uFace >= 2) {
      
      if (abs(uRect.z-64.0)<0.1 && abs(uRect.w-129.0)<0.1) {
        vec2 gaze = uEyeState[uFace-2].zw;
        vec2 q = p-uRect.xy-vec2(31.8,64.6)-clamp(gaze,vec2(-2.5,-2.),vec2(2.5,2.));
        vec2 axis = normalize(vec2(0.098,1.0));
        float sd = length(q-axis*clamp(dot(q,axis),-35.7,35.7))-24.3;
        float w = max(0.35,0.63*fwidth(sd));
        c = vec4(0.126,0.118,0.126,1.)*(1.-smoothstep(-w,w,sd));
      } else c = eyeBall(uFace-2,p);
    } else {
      c = texAt(p);
    }
    outColor = c * uAlpha;
  }`;
  const LIGHT_VS = VS.replace("out vec2 vUv;", "in float aHeadWeight; out float vHeadWeight; out vec2 vScreen; out vec2 vUv;").replace("vUv = aUv;", "vHeadWeight = aHeadWeight; vScreen = vec2((aPos.x * uScale.x + uOffset.x + 1.0) * 0.5, (1.0 - aPos.y * uScale.y - uOffset.y) * 0.5); vUv = aUv;");
  const LIGHT_FS = FS.replace("uniform sampler2D uTex;", `uniform sampler2D uTex;
    uniform sampler2D uNormal; uniform int uFaceNormals; in float vHeadWeight; in vec2 vScreen;
    uniform mat3 uHeadRotation; uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uAmbientColor;
    uniform vec4 uLighting; uniform vec4 uSurface; uniform float uAspect; uniform int uCel;`).replace("outColor = c * uAlpha;", `
      // RG hold the smooth surface normal, BA the painting's relief (see lighting/normals.ts).
      vec4 encoded = texture(uNormal, uFaceNormals == 1 ? p / vec2(${IMG.w}.0,${IMG.h}.0) : materialUv);
      vec2 base = encoded.rg * 2.0 - 1.0;
      vec3 n = vec3(base, sqrt(max(0.0, 1.0 - dot(base, base))));
      n = normalize(n + vec3((encoded.ba * 2.0 - 1.0) * smoothstep(1.2,1.7,length(p-uMouth.xy)/max(uMouth.w,1.0)) * uSurface.w * ${DETAIL_SCALE.toFixed(3)}, 0.0));
      n = normalize(mix(n, uHeadRotation * n, vHeadWeight));
      vec2 toLight = (uLight.xy - vScreen) * vec2(uAspect, 1.0);
      vec3 light = normalize(vec3(toLight, uLight.z));
      float ndl = dot(n, light);
      float diffuse;
      if (uCel == 1) {
        float w = 0.01 + uSurface.x * 0.08;
        diffuse = 0.2 + 0.45 * smoothstep(${TERMINATOR.toFixed(3)} - w, ${TERMINATOR.toFixed(3)} + w, ndl) + 0.35 * smoothstep(0.55 - w, 0.55 + w, ndl);
      } else {
        float s = 0.05 + uSurface.x * 0.5;
        diffuse = smoothstep(${TERMINATOR.toFixed(3)} - s, ${TERMINATOR.toFixed(3)} + s, ndl) * (0.35 + 0.65 * max(0.0, ndl));
      }
      float reach = dot(toLight, toLight) / (uLighting.w * uLighting.w);
      float attenuation = 1.0 / (1.0 + reach);
      vec3 radiance = uLightColor * uLighting.y * attenuation;
      // A light close to the surface may brighten a little, but must not bleach painted colours.
      vec3 irradiance = min(uAmbientColor * uLighting.z + radiance * diffuse, vec3(${MAX_IRRADIANCE.toFixed(3)}));
      // Painted shadows are deeper versions of the base colour, not grey: multiply by the colour
      // itself as the surface turns away from the light.
      vec3 albedo = c.rgb / max(c.a, 1e-4);
      float dark = 1.0 - clamp(dot(irradiance, vec3(0.3333)), 0.0, 1.0);
      vec3 shaded = c.rgb * mix(vec3(1.0), albedo, dark * ${SHADOW_SATURATION.toFixed(3)}) * irradiance;
      float specular = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * uSurface.y;
      if (uCel == 1) specular = smoothstep(0.3, 0.35, specular) * uSurface.y;
      vec2 side = length(n.xy) > 0.001 ? normalize(n.xy) : vec2(0.0);
      float rim = pow(1.0 - max(n.z, 0.0), 4.0) * smoothstep(-0.2, 0.7, dot(side, normalize(toLight + vec2(1e-4)))) * uSurface.z;
      shaded += radiance * (specular * max(0.0, ndl) + rim) * c.a;
      // Strength blends between the original painting and the relit result; alpha is unchanged.
      c.rgb = clamp(mix(c.rgb, shaded, uLighting.x), vec3(0.0), vec3(c.a));
      outColor = c * uAlpha;`);
  const LINE_VS = `#version 300 es
  in vec2 aPos; uniform vec2 uScale; uniform vec2 uOffset;
  void main() { gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); gl_PointSize = 7.0; }`;
  const LINE_FS = `#version 300 es
  precision mediump float; uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;
  function compile(gl, vs, fs) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
      gl.deleteShader(sh);
    }
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.bindAttribLocation(prog, 1, "aUv");
    gl.bindAttribLocation(prog, 2, "aHeadWeight");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const u = {};
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i2 = 0; i2 < n; i2++) {
      const name = gl.getActiveUniform(prog, i2).name.replace("[0]", "");
      u[name] = gl.getUniformLocation(prog, name);
    }
    return { prog, u };
  }
  function axis(start, len, cell, fine) {
    const out = [start];
    let v = start;
    while (v < start + len - 0.5) {
      const c = fine && v >= fine.from && v < fine.to ? fine.cell : cell;
      v = Math.min(start + len, v + c);
      out.push(v);
    }
    return out;
  }
  function buildGrid(rect, cell, alpha, alphaW, fine = null) {
    const [rx, ry, rw, rh] = rect;
    const xs = axis(rx, rw, cell, fine && { from: fine.x0, to: fine.x1, cell: fine.cell });
    const ys = axis(ry, rh, cell, fine && { from: fine.y0, to: fine.y1, cell: fine.cell });
    const cols = xs.length - 1, rows = ys.length - 1;
    const nv = (cols + 1) * (rows + 1);
    const rest = new Float32Array(nv * 2), uv = new Float32Array(nv * 2);
    for (let j = 0; j <= rows; j++) for (let i2 = 0; i2 <= cols; i2++) {
      const k = j * (cols + 1) + i2;
      rest[k * 2] = xs[i2];
      rest[k * 2 + 1] = ys[j];
      uv[k * 2] = (xs[i2] - rx) / rw;
      uv[k * 2 + 1] = (ys[j] - ry) / rh;
    }
    const tris = [], lines = [];
    const alphaH = alpha.length / alphaW;
    const ax = alphaW === 1 ? 0 : 1;
    for (let j = 0; j < rows; j++) for (let i2 = 0; i2 < cols; i2++) {
      const x0 = Math.floor(xs[i2] - rx) * ax - 2, x1 = Math.ceil(xs[i2 + 1] - rx) * ax + 2;
      const y0 = Math.floor(ys[j] - ry) * ax - 2, y1 = Math.ceil(ys[j + 1] - ry) * ax + 2;
      let any = false;
      for (let y = Math.max(0, y0); y < Math.min(alphaH, y1) && !any; y += 1)
        for (let x2 = Math.max(0, x0); x2 < Math.min(alphaW, x1); x2 += 1)
          if (alpha[y * alphaW + x2] > 3) {
            any = true;
            break;
          }
      if (!any) continue;
      const a = j * (cols + 1) + i2, b = a + 1, c = a + cols + 1, d = c + 1;
      tris.push(a, b, c, b, d, c);
      lines.push(a, b, a, c, b, c);
      if (i2 === cols - 1) lines.push(b, d);
      if (j === rows - 1) lines.push(c, d);
    }
    return { rect, cols, rows, rest, uv, pos: new Float32Array(rest), tris: new Uint32Array(tris), lines: new Uint32Array(lines) };
  }
  class Renderer {
    // padTop / padSide: margin around the image, as a share of its height / width. A negative
    // padTop pushes the top of the image above the canvas (hides a cut-off top edge).
    // viewport: { scale, x, y } shows that part of the source image instead (see view.js).
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{ padTop?: number, padSide?: number, fit?: 'contain' | 'cover', viewport?: import('./view.js').Viewport | null }} [options]
     */
    constructor(canvas, { padTop = 0, padSide = 0, fit = "contain", viewport = null } = {}) {
      this.pad = { top: padTop, side: padSide };
      this.fit = fit;
      this.viewport = parseViewport(viewport);
      const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true, alpha: true, preserveDrawingBuffer: false });
      if (!gl) throw new Error("WebGL2 is not available");
      this.gl = gl;
      this.canvas = canvas;
      this.main = compile(gl, VS, FS);
      this.line = compile(gl, LINE_VS, LINE_FS);
      this.layers = [];
      this.lighting = DEFAULT_LIGHTING;
      this.lightingStats = { normalMs: 0, computedLayers: 0, cachedLayers: 0 };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    texture(img) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    addLayer(name, img, mesh, opts = {}) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.DYNAMIC_DRAW);
      for (const prog of [this.main, this.line]) {
        const loc = gl.getAttribLocation(prog.prog, "aPos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      }
      const uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);
      const uvLoc = gl.getAttribLocation(this.main.prog, "aUv");
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);
      const triBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.tris, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      const lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.lines, gl.STATIC_DRAW);
      let faceMode = opts.face ? 1 : 0;
      if (opts.eyeBall !== void 0) faceMode = 2 + opts.eyeBall;
      if (opts.halfEye !== void 0) faceMode = 4 + opts.halfEye;
      const layer = { name, image: img, mesh, tex: this.texture(img), vao, posBuf, uvBuf, triBuf, lineBuf, visible: true, faceMode, color: opts.color || [1, 1, 1, 1] };
      this.layers.push(layer);
      return layer;
    }
    destroy() {
      const gl = this.gl;
      for (const layer of this.layers) {
        gl.deleteTexture(layer.tex);
        if (layer.normal) gl.deleteTexture(layer.normal);
        if (layer.headBuf) gl.deleteBuffer(layer.headBuf);
        gl.deleteVertexArray(layer.vao);
        for (const buffer of [layer.posBuf, layer.uvBuf, layer.triBuf, layer.lineBuf]) gl.deleteBuffer(buffer);
      }
      gl.deleteProgram(this.main.prog);
      gl.deleteProgram(this.line.prog);
      if (this.lit) gl.deleteProgram(this.lit.prog);
      this.shadow?.destroy();
      this.layers.length = 0;
    }
    setLighting(value) {
      this.lighting = parseLighting({ ...DEFAULT_LIGHTING, ...value }) ?? DEFAULT_LIGHTING;
      if (!this.lighting.enabled) return;
      const gl = this.gl;
      if (!this.lit) this.lit = compile(gl, LIGHT_VS, LIGHT_FS);
      for (const layer of this.layers) {
        if (layer.normal || layer.overlay) continue;
        const data = layerNormals(layer.image, layer.mesh.rect, rig, !/^(eye|mouth)/.test(layer.name));
        this.lightingStats.normalMs += data.ms;
        this.lightingStats[data.computed ? "computedLayers" : "cachedLayers"]++;
        layer.normal = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, layer.normal);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, data.width, data.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.data);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const weights = new Float32Array(layer.mesh.rest.length / 2);
        for (let i2 = 0; i2 < weights.length; i2++) weights[i2] = engine.headWeight(layer.mesh.rest[i2 * 2], layer.mesh.rest[i2 * 2 + 1]);
        layer.headBuf = gl.createBuffer();
        gl.bindVertexArray(layer.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, layer.headBuf);
        gl.bufferData(gl.ARRAY_BUFFER, weights, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
      }
      gl.bindVertexArray(null);
      if (this.lighting.shadow && !this.shadow) this.shadow = new DropShadow(gl, compile);
    }
    resize() {
      const c = this.canvas, dpr = Math.min(globalThis.cap ? 2 : Math.max(1, window.devicePixelRatio || 1), (globalThis.cap || 2160) / Math.max(1, c.clientHeight), (globalThis.cap ? globalThis.cap * 1.78 : 3840) / Math.max(1, c.clientWidth));
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const { s, ox, oy } = viewTransform(w, h, c.clientWidth, IMG, this.pad, this.fit, this.viewport);
      this.scale = [2 * s / w, -2 * s / h];
      this.offset = [-1 + 2 * ox / w, 1 - 2 * oy / h];
      this.pxScale = s;
      this.pxOff = [ox, oy];
    }
    // Takes effect from the next draw; null restores the configured fit and padding.
    setViewport(viewport) {
      this.viewport = parseViewport(viewport);
    }
    draw(state) {
      const gl = this.gl;
      this.resize();
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const lit = this.lighting.enabled, shadow = lit && this.lighting.shadow;
      if (shadow) this.shadow.begin(this.canvas.width, this.canvas.height);
      const m = lit ? this.lit : this.main;
      this.current = m;
      gl.useProgram(m.prog);
      if (lit) {
        const light = this.lighting;
        gl.uniform1i(m.u.uNormal, 1);
        gl.uniform3f(m.u.uLight, light.x, light.y, light.z);
        gl.uniform3f(m.u.uLightColor, (light.color >> 16 & 255) / 255, (light.color >> 8 & 255) / 255, (light.color & 255) / 255);
        gl.uniform3f(m.u.uAmbientColor, (light.ambientColor >> 16 & 255) / 255, (light.ambientColor >> 8 & 255) / 255, (light.ambientColor & 255) / 255);
        gl.uniform4f(m.u.uLighting, light.strength, light.intensity, light.ambient, light.reach);
        gl.uniform4f(m.u.uSurface, light.softness, light.specular, light.rim, light.detail);
        gl.uniform1f(m.u.uAspect, this.canvas.width / this.canvas.height);
        gl.uniform1i(m.u.uCel, light.mode === "cel" ? 1 : 0);
        gl.uniformMatrix3fv(m.u.uHeadRotation, false, headRotation(state.angleX ?? 0, state.angleY ?? 0, state.angleZ ?? 0, rig.head.maxRoll));
      }
      gl.uniform2fv(m.u.uScale, this.scale);
      gl.uniform2fv(m.u.uOffset, this.offset);
      gl.uniform1i(m.u.uTex, 0);
      gl.uniform4fv(m.u.uEyeBox, EYES.flatMap((e) => [e.x0, e.x1, 0, 0]));
      gl.uniform1fv(m.u.uEyeTop, EYES.flatMap((e) => e.top));
      gl.uniform1fv(m.u.uEyeBot, EYES.flatMap((e) => e.bot));
      gl.uniform4fv(m.u.uEyeState, state.eyes);
      gl.uniform4f(m.u.uMouth, MOUTH.cx, MOUTH.cy, MOUTH.angle, MOUTH.halfLen);
      gl.uniform4f(m.u.uMouthState, state.mouthOpen, state.mouthForm, MOUTH.bow, 0);
      gl.uniform4f(m.u.uCheeks, CHEEKS[0][0], CHEEKS[0][1], CHEEKS[1][0], CHEEKS[1][1]);
      gl.uniform1f(m.u.uCheek, state.cheek);
      gl.activeTexture(gl.TEXTURE0);
      for (const L of this.layers) {
        if (!L.visible || L.overlay) continue;
        this.drawLayer(L, L.alpha ?? 1);
      }
      if (this.original && state.originalAlpha > 0) this.drawLayer(this.original, state.originalAlpha);
      if (shadow) this.shadow.composite(this.lighting);
      if (state.showMesh) {
        const l = this.line;
        gl.useProgram(l.prog);
        gl.uniform2fv(l.u.uScale, this.scale);
        gl.uniform2fv(l.u.uOffset, this.offset);
        for (const L of this.layers) {
          if (!L.visible || L.overlay) continue;
          gl.bindVertexArray(L.vao);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.lineBuf);
          gl.uniform4fv(l.u.uColor, L.color);
          gl.drawElements(gl.LINES, L.mesh.lines.length, gl.UNSIGNED_INT, 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.triBuf);
        }
        if (state.joints?.length) this.drawPoints(state.joints);
        gl.bindVertexArray(null);
      }
    }
    drawLayer(L, alpha) {
      const gl = this.gl, m = this.current;
      gl.useProgram(m.prog);
      gl.bindVertexArray(L.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, L.posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.mesh.pos);
      if (this.lighting.enabled) {
        gl.activeTexture(gl.TEXTURE1);
        const face = /^(eye|mouth)/.test(L.name) && this.layers.find((layer) => layer.name === "base");
        gl.uniform1i(m.u.uFaceNormals, face ? 1 : 0);
        gl.bindTexture(gl.TEXTURE_2D, face ? face.normal : L.normal);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.bindTexture(gl.TEXTURE_2D, L.tex);
      gl.uniform4fv(m.u.uRect, L.mesh.rect);
      gl.uniform1i(m.u.uFace, L.faceMode);
      gl.uniform1f(m.u.uAlpha, alpha);
      gl.drawElements(gl.TRIANGLES, L.mesh.tris.length, gl.UNSIGNED_INT, 0);
    }
    drawPoints(pts) {
      const gl = this.gl, l = this.line;
      if (!this.pointBuf) {
        this.pointBuf = gl.createBuffer();
        this.pointVao = gl.createVertexArray();
        gl.bindVertexArray(this.pointVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
        const loc = gl.getAttribLocation(l.prog, "aPos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      }
      gl.bindVertexArray(this.pointVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts.flat()), gl.DYNAMIC_DRAW);
      gl.uniform4f(l.u.uColor, 1, 0.85, 0.2, 1);
      gl.drawArrays(gl.POINTS, 0, pts.length);
    }
    // canvas CSS px -> source image px
    toImage(cx2, cy2) {
      if (!this.pxOff) return null;
      const dpr = this.canvas.width / this.canvas.clientWidth;
      return [(cx2 * dpr - this.pxOff[0]) / this.pxScale, (cy2 * dpr - this.pxOff[1]) / this.pxScale];
    }
  }
  return { Renderer, buildGrid };
}

// packages/runtime/src/engine/physics.js
function createPhysics(engine, rig) {
  const { applyHead, applyBody, TASSELS, tasselAnchor } = engine;
  const STRANDS = (rig.strands ?? []).map((strand) => {
    if (strand.nodes.length === 4) return strand;
    const nodes = Array.from({ length: 4 }, (_, i2) => {
      const f = i2 / 3 * (strand.nodes.length - 1);
      const k = Math.min(strand.nodes.length - 2, Math.floor(f));
      const t = f - k;
      return [0, 1].map((axis) => strand.nodes[k][axis] + (strand.nodes[k + 1][axis] - strand.nodes[k][axis]) * t);
    });
    return { ...strand, nodes };
  });
  const STRAND_K = [0, 300, 200, 140], STRAND_COUPLE = 0.9, STRAND_DAMP = 7;
  const HAIR_TUNE = { stiff: 1.7, damp: 1.6, couple: 0.85, reach: 0.9, bind: 4 };
  const FRINGE = Math.min(6, STRANDS.filter((s) => s.name.startsWith("bang")).length);
  const TASSEL_TUNE = { freq: 0.7, zeta: 0.22, hang: 0.85, inertia: 0.32, wind: 0.03, max: 0.55, smooth: 6 };
  const rotV = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const softLimit = (v, m) => {
    const l = Math.hypot(v[0], v[1]);
    if (l < 1e-6) return v;
    const k = m * Math.tanh(l / m) / l;
    return [v[0] * k, v[1] * k];
  };
  const HAIR = Object.fromEntries(Object.entries(rig.buns ?? {}).map(([key, area]) => [key, { at: [area.cx, area.cy], k: 260, c: 11, hang: 3, max: 4 }]));
  const clampLen = (v, m) => {
    const l = Math.hypot(v[0], v[1]);
    if (l > m) {
      v[0] *= m / l;
      v[1] *= m / l;
    }
  };
  class Physics {
    constructor() {
      this.gain = 1;
      this.out = { gain: 1, bunL: [0, 0], bunR: [0, 0] };
      this.hair = {};
      for (const k of Object.keys(HAIR)) {
        this.hair[k] = { p: null, v: [0, 0] };
        this.out[k] = [0, 0];
      }
      this.strands = STRANDS.map(() => ({ p: null, v: [[0, 0], [0, 0], [0, 0], [0, 0]] }));
      this.out.strands = STRANDS.map(() => [[0, 0], [0, 0], [0, 0], [0, 0]]);
      this.chains = TASSELS.map((t) => {
        const dx = t.tip[0] - t.pivot[0], dy = t.tip[1] - t.pivot[1], L = Math.hypot(dx, dy);
        const dir = [dx / L, dy / L];
        return { t, dir, L1: L * t.split, L2: L * (1 - t.split), pts: null, prev: null, phi: [0, 0], anchor: [0, 0] };
      });
      this.time = 0;
    }
    hairAnchor(at, P) {
      const p = [at[0], at[1]];
      applyHead(p, 1, P);
      applyBody(p, at[1], P);
      return p;
    }
    step(P, dt) {
      engine.stepBody?.(P, dt);
      const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = Math.min(dt, 0.05) / sub;
      const roll = -P.angleZ / 30 * rig.head.maxRoll - P.bodyAngleZ / 10 * rig.body.maxRoll;
      const g = this.gain;
      STRANDS.forEach((cfg, si) => {
        const st = this.strands[si], out = this.out.strands[si];
        const target = cfg.nodes.map((n) => this.hairAnchor(n, P));
        if (!st.p) st.p = target.map((t) => [...t]);
        const phase = si * 1.7;
        for (let i2 = 0; i2 < sub; i2++) {
          const t = this.time + i2 * h;
          for (let j = 1; j < 4; j++) {
            const hang = Math.hypot(cfg.nodes[j][0] - cfg.nodes[0][0], cfg.nodes[j][1] - cfg.nodes[0][1]);
            const wind = (Math.sin(t * 1.3) * 0.5 + Math.sin(t * 3.1) * 0.3 + Math.sin(t * 4.7 + phase) * 0.2) * cfg.max * 0.1 * j / 3;
            const parent = [st.p[j - 1][0] - target[j - 1][0], st.p[j - 1][1] - target[j - 1][1]];
            const tx = target[j][0] + parent[0] * STRAND_COUPLE * HAIR_TUNE.couple - Math.sin(roll) * hang * 0.12 + wind;
            const ty = target[j][1] + parent[1] * STRAND_COUPLE * HAIR_TUNE.couple;
            const k = STRAND_K[j] * cfg.k * HAIR_TUNE.stiff / Math.max(0.35, g), c = STRAND_DAMP * HAIR_TUNE.damp * Math.sqrt(HAIR_TUNE.stiff) / Math.max(0.5, Math.sqrt(g));
            const v = st.v[j], q = st.p[j];
            v[0] += (k * (tx - q[0]) - c * v[0]) * h;
            v[1] += (k * (ty - q[1]) - c * v[1]) * h;
            q[0] += v[0] * h;
            q[1] += v[1] * h;
          }
          st.p[0] = [...target[0]];
        }
        for (let j = 0; j < 4; j++) {
          const o = [st.p[j][0] - target[j][0], st.p[j][1] - target[j][1]];
          out[j] = softLimit(o, Math.max(0.5, cfg.max * HAIR_TUNE.reach * Math.max(1, g) * j / 3));
        }
      });
      for (const [k, cfg] of Object.entries(HAIR)) {
        const s = this.hair[k];
        const a = this.hairAnchor(cfg.at, P);
        const wind = Math.sin(this.time * 1.3 + cfg.at[0] * 0.01) * 0.6 + Math.sin(this.time * 2.9 + cfg.at[1] * 0.02) * 0.4;
        const tx = a[0] - Math.sin(roll) * cfg.hang + wind * cfg.max * 0.12;
        const ty = a[1];
        if (!s.p) s.p = [tx, ty];
        const k2 = cfg.k / Math.max(0.35, g), c2 = cfg.c / Math.max(0.5, Math.sqrt(g));
        for (let i2 = 0; i2 < sub; i2++) {
          s.v[0] += (k2 * (tx - s.p[0]) - c2 * s.v[0]) * h;
          s.v[1] += (k2 * (ty - s.p[1]) - c2 * s.v[1]) * h;
          s.p[0] += s.v[0] * h;
          s.p[1] += s.v[1] * h;
        }
        const o = [s.p[0] - a[0], s.p[1] - a[1]];
        clampLen(o, cfg.max * Math.max(1, g));
        this.out[k] = o;
      }
      this.out.gain = 1;
      const O = this.out.strands;
      for (let pass = 0; pass < HAIR_TUNE.bind; pass++) for (let j = 1; j < 4; j++) {
        const snap = O.slice(0, FRINGE).map((o) => [...o[j]]);
        for (let i2 = 0; i2 < FRINGE; i2++) {
          const l = snap[Math.max(0, i2 - 1)], r = snap[Math.min(FRINGE - 1, i2 + 1)];
          for (const a of [0, 1]) O[i2][j][a] = snap[i2][a] * 0.5 + (l[a] + r[a]) * 0.25;
        }
      }
      for (const ch of this.chains) {
        const A = tasselAnchor(ch.t, P, this.out, [0, 0]);
        if (!ch.st) ch.st = { th: [0, 0], w: [0, 0], pos: [...A], vel: [0, 0], acc: [0, 0] };
        const st = ch.st, T = TASSEL_TUNE;
        const vel = [(A[0] - st.pos[0]) / Math.max(dt, 1e-3), (A[1] - st.pos[1]) / Math.max(dt, 1e-3)];
        const kf = 1 - Math.exp(-dt * T.smooth);
        const acc = [(vel[0] - st.vel[0]) / Math.max(dt, 1e-3), (vel[1] - st.vel[1]) / Math.max(dt, 1e-3)];
        st.acc = [st.acc[0] + (acc[0] - st.acc[0]) * kf, st.acc[1] + (acc[1] - st.acc[1]) * kf];
        st.vel = [st.vel[0] + (vel[0] - st.vel[0]) * kf, st.vel[1] + (vel[1] - st.vel[1]) * kf];
        st.pos = [...A];
        const nrm = [-ch.dir[1], ch.dir[0]];
        const push = -(st.acc[0] * nrm[0] + st.acc[1] * nrm[1]) / (ch.L1 + ch.L2) * T.inertia;
        const wind = (Math.sin(this.time * 0.9 + ch.t.pivot[0]) * 0.6 + Math.sin(this.time * 0.37 + ch.t.pivot[1]) * 0.4) * T.wind;
        const target = -roll * T.hang + wind;
        const w1 = 2 * Math.PI * T.freq / Math.sqrt(Math.max(0.4, g)), w2 = w1 * 1.35;
        for (let i2 = 0; i2 < sub; i2++) {
          const a1 = -w1 * w1 * (st.th[0] - target) - 2 * T.zeta * w1 * st.w[0] + push;
          st.w[0] += a1 * h;
          st.th[0] += st.w[0] * h;
          const a2 = -w2 * w2 * (st.th[1] - st.th[0]) - 2 * T.zeta * w2 * st.w[1] + push * 0.4 + a1 * 0.5;
          st.w[1] += a2 * h;
          st.th[1] += st.w[1] * h;
        }
        st.th[0] = Math.max(-T.max, Math.min(T.max, st.th[0]));
        st.th[1] = Math.max(-T.max * 1.4, Math.min(T.max * 1.4, st.th[1]));
        ch.phi = [st.th[0], st.th[1]];
        const d1 = rotV(ch.dir, st.th[0]), d2 = rotV(ch.dir, st.th[1]);
        const p1 = [A[0] + d1[0] * ch.L1, A[1] + d1[1] * ch.L1];
        ch.pts = [[...A], p1, [p1[0] + d2[0] * ch.L2, p1[1] + d2[1] * ch.L2]];
        ch.anchor = A;
      }
      this.time += dt;
      return this.out;
    }
  }
  return { Physics };
}

// packages/runtime/src/engine/cloth-pendulum.js
var dot = (a, b) => a.reduce((s, v, i2) => s + v * b[i2], 0);
function solve(matrix, rhs) {
  const n = rhs.length, l = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i2 = 0; i2 < n; i2++) for (let j = 0; j <= i2; j++) {
    let v = matrix[i2][j];
    for (let k = 0; k < j; k++) v -= l[i2][k] * l[j][k];
    l[i2][j] = i2 === j ? Math.sqrt(Math.max(1e-18, v)) : v / l[j][j];
  }
  const y = [], x2 = [];
  for (let i2 = 0; i2 < n; i2++) y[i2] = (rhs[i2] - dot(l[i2].slice(0, i2), y)) / l[i2][i2];
  for (let i2 = n - 1; i2 >= 0; i2--) {
    let v = y[i2];
    for (let j = i2 + 1; j < n; j++) v -= l[j][i2] * x2[j];
    x2[i2] = v / l[i2][i2];
  }
  return x2;
}
function eigenSymmetric(input) {
  const a = input.map((r) => [...r]), n = a.length, u = a.map((_, i2) => a.map((_2, j) => +(i2 === j)));
  for (let it = 0; it < 100 * n * n; it++) {
    let p = 0, q = 1, largest = 0;
    for (let i2 = 0; i2 < n; i2++) for (let j = i2 + 1; j < n; j++) if (Math.abs(a[i2][j]) > largest) {
      largest = Math.abs(a[i2][j]);
      p = i2;
      q = j;
    }
    if (largest < 1e-12) break;
    const phi = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(phi), s = Math.sin(phi);
    const app = a[p][p], aqq = a[q][q], apq = a[p][q];
    for (let k = 0; k < n; k++) if (k !== p && k !== q) {
      const x2 = a[k][p], y = a[k][q];
      a[k][p] = a[p][k] = c * x2 - s * y;
      a[k][q] = a[q][k] = s * x2 + c * y;
    }
    a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    a[p][q] = a[q][p] = 0;
    for (let k = 0; k < n; k++) {
      const x2 = u[k][p], y = u[k][q];
      u[k][p] = c * x2 - s * y;
      u[k][q] = s * x2 + c * y;
    }
  }
  return { values: a.map((r, i2) => r[i2]), vectors: u };
}
function pendulumSystem(lengths, gravity, zeta, highModeDamping = 1) {
  const mass = lengths.map((_, i2) => lengths.slice(i2).reduce((s, x2) => s + x2, 0));
  const coefficient = lengths.map((li, i2) => lengths.map((lj, j) => mass[Math.max(i2, j)] * li * lj));
  const stiffness = lengths.map((li, i2) => gravity * mass[i2] * li);
  const rootK = stiffness.map(Math.sqrt);
  const e = eigenSymmetric(coefficient.map((r, i2) => r.map((v, j) => v / rootK[i2] / rootK[j])));
  const firstMode = e.values.indexOf(Math.max(...e.values));
  const damping = lengths.map((_, i2) => lengths.map((_2, j) => rootK[i2] * rootK[j] * e.values.reduce((s, v, k) => s + e.vectors[i2][k] * e.vectors[j][k] * 2 * zeta * Math.sqrt(v) * (k === firstMode ? 1 : highModeDamping), 0)));
  return { lengths, mass, coefficient, stiffness, damping, frequencies: e.values.map((v) => 1 / Math.sqrt(v) / (2 * Math.PI)).sort((a, b) => a - b), angles: lengths.map(() => 0), velocities: lengths.map(() => 0) };
}
function pendulumEnergy(s, q = s.angles, v = s.velocities) {
  let energy = s.stiffness.reduce((sum, k, i2) => sum + k * (1 - Math.cos(q[i2])), 0);
  for (let i2 = 0; i2 < q.length; i2++) for (let j = 0; j < q.length; j++) energy += 0.5 * s.coefficient[i2][j] * Math.cos(q[i2] - q[j]) * v[i2] * v[j];
  return energy;
}
function stepPendulum(s, h, ax = 0, gravityRatio = 1) {
  const q = s.angles, v = s.velocities;
  const m = s.coefficient.map((row2, i2) => row2.map((a, j) => a * Math.cos(q[i2] - q[j])));
  const rhs = q.map((angle, i2) => dot(m[i2], v) + h * (-s.stiffness[i2] * gravityRatio * Math.sin(angle) - ax * s.mass[i2] * s.lengths[i2] * Math.cos(angle) - s.coefficient[i2].reduce((sum, a, j) => sum + a * Math.sin(angle - q[j]) * v[j] * v[j], 0)));
  let nextV = solve(m.map((row2, i2) => row2.map((a, j) => a + h * s.damping[i2][j])), rhs);
  let nextQ = q.map((a, i2) => a + h * nextV[i2]);
  if (ax === 0 && gravityRatio === 1) {
    const old = pendulumEnergy(s), potential = pendulumEnergy(s, nextQ, nextV.map(() => 0)), next2 = pendulumEnergy(s, nextQ, nextV);
    if (next2 > old) {
      if (potential > old) {
        nextQ = [...q];
        nextV = v.map((x2) => x2 * 0.999);
      } else {
        const scale = Math.sqrt(Math.max(0, (old - potential) / Math.max(1e-30, next2 - potential)));
        nextV = nextV.map((x2) => x2 * scale);
      }
    }
  }
  s.angles = nextQ;
  s.velocities = nextV;
}

// packages/runtime/src/engine/cloth-tuning.js
var CLOTH_DEFAULTS = Object.freeze({
  responseGain: 1,
  swing: 1,
  stiffness: 1,
  damping: 1,
  follow: 0.85,
  cohesion: 3,
  wind: 0.05,
  max: 20
});
var CLOTH_OPTIONAL_DEFAULTS = Object.freeze({ tierGain: 1, highModeDamping: 1 });
function checkClothTuning(tuning) {
  if (!tuning || typeof tuning !== "object" || Array.isArray(tuning)) throw new TypeError("Expected cloth tuning");
  for (const [key, value] of Object.entries(tuning)) {
    if (!Object.hasOwn(CLOTH_DEFAULTS, key) && !Object.hasOwn(CLOTH_OPTIONAL_DEFAULTS, key)) throw new RangeError(`Unknown cloth tuning: ${key}`);
    if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${key}: expected a finite number`);
    if (["tierGain", "highModeDamping", "responseGain", "swing", "stiffness", "damping", "max"].includes(key) && value <= 0) throw new RangeError(`${key}: must be positive`);
    if (["follow", "wind"].includes(key) && (value < 0 || key === "follow" && value > 1)) throw new RangeError(`${key}: out of range`);
    if (key === "cohesion" && (!Number.isInteger(value) || value < 0 || value > 8)) throw new RangeError("cohesion: expected an integer from 0 to 8");
  }
}

// packages/runtime/src/engine/cloth.js
function resample(line2, n) {
  const lengths = [0];
  for (let i2 = 1; i2 < line2.length; i2++)
    lengths.push(lengths[i2 - 1] + Math.hypot(line2[i2][0] - line2[i2 - 1][0], line2[i2][1] - line2[i2 - 1][1]));
  const total = lengths.at(-1);
  return Array.from({ length: n }, (_, k) => {
    const d = total * k / (n - 1);
    let i2 = 1;
    while (i2 < line2.length - 1 && lengths[i2] < d) i2++;
    const u = (d - lengths[i2 - 1]) / Math.max(1e-9, lengths[i2] - lengths[i2 - 1]);
    return [0, 1].map((a) => line2[i2 - 1][a] + (line2[i2][a] - line2[i2 - 1][a]) * u);
  });
}
function createCloth(engine, rig) {
  const { baseWeights, deformBase } = engine;
  const TUNE = { bounceHz: 2.6, zeta: 0.25 };
  const metersPerPixel = rig.legs ? 0.8 / ((Math.hypot(...rig.legs.left.ankle.map((v, i2) => v - rig.legs.left.hip[i2])) + Math.hypot(...rig.legs.right.ankle.map((v, i2) => v - rig.legs.right.hip[i2]))) / 2) : 1.6 / rig.image.height;
  const inertiaLength = 0.8;
  const garments = (rig.cloth ?? []).map((c) => {
    const grid = clothGrid(c);
    const cols = grid.custom ? grid.cols : c.columns ?? 8, rows = grid.custom ? grid.rows : c.rows ?? 5;
    const top = resample(c.waist, cols), bot = resample(c.hem, cols);
    const rest = new Float64Array(rows * cols * 2);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const v = r / (rows - 1), i2 = (r * cols + k) * 2;
      rest[i2] = top[k][0] + (bot[k][0] - top[k][0]) * v;
      rest[i2 + 1] = top[k][1] + (bot[k][1] - top[k][1]) * v;
    }
    if (grid.custom) rest.set(grid.rest);
    const pinned = Array.from({ length: cols }, (_, k) => {
      const top2 = k * 2, bottom = ((rows - 1) * cols + k) * 2;
      return !grid.custom && Math.hypot(rest[bottom] - rest[top2], rest[bottom + 1] - rest[top2 + 1]) <= 1;
    });
    return {
      grid,
      pinned,
      pendulums: (
        /** @type {ReturnType<typeof pendulumSystem>[]} */
        []
      ),
      systemKey: null,
      c,
      gravity: 9.80665 / (c.scale === void 0 ? metersPerPixel : c.scale / 1e3),
      tuning: Object.fromEntries(Object.entries({ ...CLOTH_DEFAULTS, ...CLOTH_OPTIONAL_DEFAULTS }).map(([key, value]) => [key, c[key] ?? value])),
      cols,
      rows,
      rest,
      top: grid.custom ? grid.top : top,
      weights: (grid.custom ? grid.top : top).map(([x2, y]) => baseWeights(x2, y, 0)),
      target: new Float64Array(rest.length),
      previous: null,
      pivotVelocity: new Float64Array(cols * 2),
      angle: new Float64Array(cols),
      angularVelocity: new Float64Array(cols),
      lowerAngle: new Float64Array(cols),
      lowerAngularVelocity: new Float64Array(cols),
      bounce: new Float64Array(cols),
      bounceVelocity: new Float64Array(cols),
      out: Float64Array.from(rest),
      physicalOut: Float64Array.from(rest),
      parent: null,
      parentLoc: null,
      meshes: []
    };
  });
  const byName = Object.fromEntries(garments.map((g) => [g.c.name, g]));
  function locate(g, x2, y) {
    const bounded = g.grid.custom || g.pinned.some(Boolean);
    let best = null;
    for (let r = 0; r < g.rows - 1; r++) for (let k = 0; k < g.cols - 1; k++) {
      const q = [(r * g.cols + k) * 2, (r * g.cols + k + 1) * 2, ((r + 1) * g.cols + k + 1) * 2, ((r + 1) * g.cols + k) * 2];
      const [ax, ay, bx, by, cx2, cy2, dx, dy] = q.flatMap((i2) => [g.rest[i2], g.rest[i2 + 1]]);
      let s = 0.5, t = 0.5;
      for (let it = 0; it < 10; it++) {
        const fx = ax * (1 - s) * (1 - t) + bx * s * (1 - t) + cx2 * s * t + dx * (1 - s) * t - x2;
        const fy = ay * (1 - s) * (1 - t) + by * s * (1 - t) + cy2 * s * t + dy * (1 - s) * t - y;
        const sx = (bx - ax) * (1 - t) + (cx2 - dx) * t, sy = (by - ay) * (1 - t) + (cy2 - dy) * t;
        const tx = (dx - ax) * (1 - s) + (cx2 - bx) * s, ty = (dy - ay) * (1 - s) + (cy2 - by) * s;
        const det = sx * ty - sy * tx;
        if (Math.abs(det) < 1e-9) break;
        s -= (fx * ty - fy * tx) / det;
        t -= (sx * fy - sy * fx) / det;
      }
      let miss = Math.max(0, -s, s - 1) + Math.max(0, -t, t - 1);
      if (bounded) {
        const u = Math.max(0, Math.min(1, s)), v = Math.max(0, Math.min(1, t));
        const px = ax * (1 - u) * (1 - v) + bx * u * (1 - v) + cx2 * u * v + dx * (1 - u) * v;
        const py = ay * (1 - u) * (1 - v) + by * u * (1 - v) + cy2 * u * v + dy * (1 - u) * v;
        miss = Math.hypot(px - x2, py - y);
      }
      if (!best || miss < best.miss) best = { q, s, t, miss };
    }
    best.s = Math.min(bounded ? 1 : 4, Math.max(bounded ? 0 : -3, best.s));
    best.t = Math.min(bounded ? 1 : 4, Math.max(bounded ? 0 : -3, best.t));
    if (bounded) {
      const point2 = [0, 0];
      place2(g.rest, best, point2);
      best.offset = [x2 - point2[0], y - point2[1]];
    }
    return best;
  }
  function place2(p, loc, out) {
    const { q, s, t } = loc, w = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t];
    out[0] = loc.offset?.[0] ?? 0;
    out[1] = loc.offset?.[1] ?? 0;
    for (let j = 0; j < 4; j++) {
      out[0] += p[q[j]] * w[j];
      out[1] += p[q[j] + 1] * w[j];
    }
    return out;
  }
  for (const g of garments) if (g.c.parent) {
    g.parent = byName[g.c.parent];
    g.parentLoc = g.top.map(([x2, y]) => locate(g.parent, x2, y));
  }
  class Cloth {
    constructor() {
      this.gain = 1;
      this.time = 0;
    }
    setTuning(name, tuning) {
      checkClothTuning(tuning);
      if (name !== null && !Object.hasOwn(byName, name)) throw new RangeError(`Unknown cloth: ${name}`);
      for (const g of garments) if (name === null || g.c.name === name) Object.assign(g.tuning, tuning);
    }
    /** Skin a layer mesh (rest/pos arrays in source px) to the named garment. */
    attach(name, mesh) {
      const g = byName[name];
      const locs = [];
      for (let i2 = 0; i2 < mesh.rest.length; i2 += 2) locs.push(locate(g, mesh.rest[i2], mesh.rest[i2 + 1]));
      g.meshes.push({ mesh, locs });
    }
    step(P, dt, phys) {
      if (dt < 0) return;
      const elapsed = Math.min(dt, 0.05), sub = Math.max(1, Math.ceil(elapsed * 240)), h = elapsed / sub;
      const a = [0, 0];
      for (const g of garments) {
        const { cols, rows, rest, target, out, angle, angularVelocity, lowerAngle, lowerAngularVelocity, bounce, bounceVelocity } = g;
        const { stiffness, damping, max: max2, swing, follow, cohesion: cohesion2, wind, responseGain, tierGain, highModeDamping } = g.tuning;
        const gain = this.gain * (responseGain ?? 1);
        const pivots = new Float64Array(cols * 2), renderPivots = new Float64Array(cols * 2), acceleration = new Float64Array(cols * 2);
        for (let k = 0; k < cols; k++) {
          if (g.parent) place2(g.parent.physicalOut, g.parentLoc[k], a);
          else deformBase(g.top[k][0], g.top[k][1], g.weights[k], P, phys, a);
          pivots[k * 2] = a[0];
          pivots[k * 2 + 1] = a[1];
          if (g.parent) place2(g.parent.out, g.parentLoc[k], a);
          renderPivots[k * 2] = a[0];
          renderPivots[k * 2 + 1] = a[1];
          for (let axis = 0; axis < 2; axis++) {
            const i2 = k * 2 + axis;
            const velocity = g.previous && elapsed > 0 ? (pivots[i2] - g.previous[i2]) / elapsed : 0;
            acceleration[i2] = elapsed > 0 ? (velocity - g.pivotVelocity[i2]) / elapsed : 0;
            g.pivotVelocity[i2] = velocity;
          }
          for (let r = 0; r < rows; r++) {
            const i2 = (r * cols + k) * 2;
            target[i2] = rest[i2] + a[0] - g.top[k][0];
            target[i2 + 1] = rest[i2 + 1] + a[1] - g.top[k][1];
          }
        }
        g.previous = pivots;
        const frequencyMultiplier = swing * Math.sqrt(stiffness);
        const verticalOmega = 2 * Math.PI * TUNE.bounceHz;
        if (g.grid.custom) {
          const key = `${frequencyMultiplier}:${damping}:${highModeDamping}`;
          if (g.systemKey !== key) {
            const previous = g.pendulums;
            g.pendulums = g.grid.lengths.map((length, k) => {
              const js = g.grid.joints[k];
              const state = pendulumSystem(js.slice(1).map((v, j) => (v - js[j]) * length * inertiaLength), g.gravity * frequencyMultiplier ** 2, TUNE.zeta * damping, highModeDamping);
              if (previous[k]) {
                state.angles = previous[k].angles;
                state.velocities = previous[k].velocities;
              }
              return state;
            });
            g.systemKey = key;
          }
          const highest = Math.max(...g.pendulums.flatMap((p) => p.frequencies));
          const count2 = Math.max(sub, Math.ceil(elapsed * highest * 32)), step = elapsed / count2;
          for (let n = 0; n < count2; n++) {
            const t = this.time + (n + 1) * step;
            const breeze = (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.3) * 0.4) * max2 * wind;
            for (let k = 0; k < cols; k++) {
              const ay = acceleration[k * 2 + 1], effectiveGravity = Math.max(g.gravity * 0.1, g.gravity - ay);
              const ax = Math.max(-8 * g.gravity, Math.min(8 * g.gravity, acceleration[k * 2])) - effectiveGravity * breeze / g.grid.lengths[k];
              stepPendulum(g.pendulums[k], step, ax, effectiveGravity / g.gravity);
              bounceVelocity[k] += (-(verticalOmega ** 2) * bounce[k] - 2 * verticalOmega * bounceVelocity[k] - ay * 0.15) * step;
              bounce[k] += bounceVelocity[k] * step;
            }
          }
          for (let pass = 0; elapsed > 0 && pass < cohesion2; pass++) for (const field of ["angles", "velocities"]) {
            const previous = g.pendulums.map((p) => [...p[field]]);
            g.pendulums.forEach((p, k) => {
              p[field] = previous[k].map((v, j) => 0.5 * v + 0.25 * (previous[Math.max(0, k - 1)][j] + previous[Math.min(cols - 1, k + 1)][j]));
            });
          }
          const renderCustom = (destination, anchors, renderGain, bendGain = 1) => {
            for (let k = 0; k < cols; k++) {
              const js = g.grid.joints[k], seam = g.grid.seams[k], length = g.grid.lengths[k];
              const vertical = max2 * 0.1 * Math.tanh(bounce[k] * renderGain / (max2 * 0.1));
              const limit2 = 2 * Math.asin(Math.min(0.95, (max2 - Math.abs(vertical)) / (2 * length)));
              const root = g.pendulums[k].angles[0];
              const angles = g.pendulums[k].angles.map((v) => {
                const displayed = bendGain === 1 ? v : root + (v - root) * bendGain;
                return limit2 * Math.tanh(displayed * renderGain / limit2);
              });
              const joints = [Array.from(anchors.slice(k * 2, k * 2 + 2))];
              for (let j = 0; j < angles.length; j++) {
                const a2 = sampleLine(seam, js[j]), b = sampleLine(seam, js[j + 1]), x2 = b[0] - a2[0], y = b[1] - a2[1], theta = angles[j];
                joints.push([joints[j][0] + x2 * Math.cos(theta) + y * Math.sin(theta), joints[j][1] - x2 * Math.sin(theta) + y * Math.cos(theta)]);
              }
              for (let r = 0; r < rows; r++) {
                const v = g.grid.fractions[k][r];
                let j = 0;
                while (j < angles.length - 1 && v > js[j + 1] + 1e-9) j++;
                const a2 = sampleLine(seam, js[j]), b = sampleLine(seam, v), u = (v - js[j]) / (js[j + 1] - js[j]);
                const theta = angles[j] * (1 - 0.1 * (1 - follow) * (1 - u)), x2 = b[0] - a2[0], y = b[1] - a2[1], i2 = (r * cols + k) * 2;
                destination[i2] = joints[j][0] + x2 * Math.cos(theta) + y * Math.sin(theta);
                destination[i2 + 1] = joints[j][1] - x2 * Math.sin(theta) + y * Math.cos(theta) + vertical * v;
              }
            }
          };
          renderCustom(g.physicalOut, pivots, 1);
          renderCustom(out, renderPivots, gain, tierGain);
          continue;
        }
        for (let n = 0; n < sub; n++) {
          const t = this.time + (n + 1) * h;
          const breeze = (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.3) * 0.4) * max2 * wind;
          for (let k = 0; k < cols; k++) {
            if (g.pinned[k]) continue;
            const i2 = k * 2, bottom = ((rows - 1) * cols + k) * 2;
            const length = Math.max(1, Math.hypot(rest[bottom] - rest[i2], rest[bottom + 1] - rest[i2 + 1]));
            const effectiveGravity = Math.max(g.gravity * 0.1, g.gravity - acceleration[i2 + 1]);
            const link = inertiaLength * length / 2;
            const omega2 = effectiveGravity / link * frequencyMultiplier * frequencyMultiplier;
            const omega = Math.sqrt(omega2), zeta = TUNE.zeta * damping;
            const low = omega * Math.sqrt(2 - Math.SQRT2), high = omega * Math.sqrt(2 + Math.SQRT2);
            const alpha = 2 * zeta * low * high / (low + high), beta = 2 * zeta / (low + high);
            const delta = angle[k] - lowerAngle[k], c = Math.cos(delta), s = Math.sin(delta);
            const v1 = angularVelocity[k], v2 = lowerAngularVelocity[k];
            const ax = Math.max(-8 * g.gravity, Math.min(8 * g.gravity, acceleration[i2]));
            const force = (ax - effectiveGravity * breeze / length) / link;
            const damp1 = alpha * (2 * v1 + c * v2) + beta * 2 * omega2 * v1;
            const damp2 = alpha * (c * v1 + v2) + beta * omega2 * v2;
            const b1 = -2 * omega2 * Math.sin(angle[k]) - s * v2 * v2 - 2 * force * Math.cos(angle[k]) - damp1;
            const b22 = -omega2 * Math.sin(lowerAngle[k]) + s * v1 * v1 - force * Math.cos(lowerAngle[k]) - damp2;
            const determinant = 2 - c * c;
            angularVelocity[k] += (b1 - c * b22) / determinant * h;
            lowerAngularVelocity[k] += (2 * b22 - c * b1) / determinant * h;
            angle[k] += angularVelocity[k] * h;
            lowerAngle[k] += lowerAngularVelocity[k] * h;
            bounceVelocity[k] += (-verticalOmega * verticalOmega * bounce[k] - 2 * verticalOmega * bounceVelocity[k] - acceleration[i2 + 1] * 0.15) * h;
            bounce[k] += bounceVelocity[k] * h;
          }
        }
        for (let pass = 0; elapsed > 0 && pass < cohesion2; pass++) for (const values of [angle, angularVelocity, lowerAngle, lowerAngularVelocity]) {
          const previous = values.slice();
          for (let k = 0; k < cols; k++) values[k] = g.pinned[k] ? 0 : previous[k] * 0.5 + (previous[Math.max(0, k - 1)] + previous[Math.min(cols - 1, k + 1)]) * 0.25;
        }
        const render = (destination, anchors, renderGain) => {
          for (let k = 0; k < cols; k++) {
            const top = k * 2, bottom = ((rows - 1) * cols + k) * 2;
            if (g.pinned[k]) {
              for (let r = 0; r < rows; r++) {
                const i2 = (r * cols + k) * 2;
                destination[i2] = rest[i2] + anchors[top] - rest[top];
                destination[i2 + 1] = rest[i2 + 1] + anchors[top + 1] - rest[top + 1];
              }
              continue;
            }
            const length = Math.max(1, Math.hypot(rest[bottom] - rest[top], rest[bottom + 1] - rest[top + 1]));
            const vertical = max2 * 0.1 * Math.tanh(bounce[k] * renderGain / (max2 * 0.1));
            const limit2 = 2 * Math.asin(Math.min(0.95, (max2 - Math.abs(vertical)) / (2 * length)));
            const theta = limit2 * Math.tanh(angle[k] * renderGain / limit2);
            const lower = limit2 * Math.tanh(lowerAngle[k] * renderGain / limit2);
            const bend = 0.1 * (1 - follow);
            const halfX = (rest[bottom] - rest[top]) / 2, halfY = (rest[bottom + 1] - rest[top + 1]) / 2;
            const jointX = anchors[top] + halfX * Math.cos(theta) + halfY * Math.sin(theta);
            const jointY = anchors[top + 1] - halfX * Math.sin(theta) + halfY * Math.cos(theta);
            for (let r = 0; r < rows; r++) {
              const v = r / (rows - 1), i2 = (r * cols + k) * 2, first = v <= 0.5;
              const u = first ? v * 2 : (v - 0.5) * 2;
              const rotation = (first ? theta : lower) * (1 - bend + bend * u), c = Math.cos(rotation), s = Math.sin(rotation);
              const x2 = halfX * u, y = halfY * u;
              destination[i2] = (first ? anchors[top] : jointX) + x2 * c + y * s;
              destination[i2 + 1] = (first ? anchors[top + 1] : jointY) - x2 * s + y * c + vertical * v;
            }
          }
        };
        render(g.physicalOut, pivots, 1);
        render(out, renderPivots, gain);
      }
      this.time += elapsed;
    }
    deform() {
      const p = [0, 0];
      for (const g of garments) for (const { mesh, locs } of g.meshes) {
        for (let v = 0; v < locs.length; v++) {
          place2(g.out, locs[v], p);
          mesh.pos[v * 2] = p[0];
          mesh.pos[v * 2 + 1] = p[1];
        }
      }
    }
    /** Grid nodes per garment, for debug overlays. */
    get grids() {
      return garments.map((g) => ({ name: g.c.name, cols: g.cols, rows: g.rows, nodes: g.out }));
    }
  }
  return { Cloth, garments };
}

// packages/runtime/src/engine/sprites.js
var OPEN_MOUTHS = /* @__PURE__ */ new Set(["mouth_a", "mouth_a_half", "mouth_i", "mouth_o", "mouth_e", "mouth_u"]);
function createSpriteModule(engine, rig) {
  const { baseWeights, deformBase, MOUTH } = engine;
  const sstep3 = (a, b, x2) => {
    const t = Math.min(1, Math.max(0, (x2 - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const MOUTH_AREA = rig.mouth.area;
  const MOUTH_SHAPES = {
    a: { sprite: "mouth_a", ref: 0.9, width: 1 },
    aHalf: { sprite: "mouth_a_half", ref: 0.55, width: 1 },
    i: { sprite: "mouth_i", ref: 0.55, width: 1 },
    e: { sprite: "mouth_a_half", ref: 0.65, width: 1.06 },
    o: { sprite: "mouth_o", ref: 0.75, width: 1 },
    u: { sprite: "mouth_o", ref: 0.75, width: 0.78 }
  };
  const MOUTH_OPEN_MIN = 0.16;
  const MOUTH_MOODS = {
    angry: "mouth_angry",
    sad: "mouth_sad",
    smile: "mouth_smile",
    shy: "mouth_shy",
    halfLidded: "mouth_half_lidded"
  };
  function classifyVowel(form, prev) {
    const pad2 = 0.07;
    const inside = (v, lo, hi) => v >= lo - (prev ? pad2 : 0) && v < hi + (prev ? pad2 : 0);
    const regions = [["i", -9, -0.55], ["e", -0.55, -0.2], ["a", -0.2, 0.35], ["o", 0.35, 0.75], ["u", 0.75, 9]];
    const was = prev && regions.find((r) => r[0] === prev || prev === "aHalf" && r[0] === "a");
    if (was && inside(form, was[1], was[2])) return was[0];
    return regions.find((r) => form >= r[1] && form < r[2])[0];
  }
  const EYE_OPEN_MIN = 0.75, EYE_CLOSED_MAX = 0.3, EYE_FADE_SEC = 0.06;
  const EYE_MOODS_DRAWN = {
    sad: "eyes_sad",
    surprise: "eyes_surprise",
    angry: "eyes_angry",
    shy: "eyes_shy",
    halfLidded: "eyes_half_lidded"
  };
  function eyeSprite(open, smile, mood = null) {
    if (mood && open >= EYE_CLOSED_MAX) return mood;
    if (open >= EYE_OPEN_MIN) return null;
    if (open < EYE_CLOSED_MAX) return smile >= 0.5 ? "eyes_smile" : "eyes_closed";
    return "eyes_half";
  }
  function mouthShape(open, form, prev = null) {
    if (open < MOUTH_OPEN_MIN) return null;
    const v = classifyVowel(form, prev);
    if (v === "a") return open >= 0.6 ? "a" : "aHalf";
    return v;
  }
  function mouthLineY(x2) {
    return MOUTH.cy + (x2 - MOUTH.cx) * Math.tan(MOUTH.angle);
  }
  function mouthCenterX() {
    return MOUTH_AREA.cx;
  }
  function mouthInner(x2, y) {
    const c = Math.cos(-MOUTH_AREA.angle), s = Math.sin(-MOUTH_AREA.angle);
    const dx = x2 - MOUTH_AREA.cx, dy = y - MOUTH_AREA.cy;
    const u = (dx * c - dy * s) / MOUTH_AREA.rx, v = (dx * s + dy * c) / MOUTH_AREA.ry;
    return 1 - sstep3(0.55, 0.95, Math.hypot(u, v));
  }
  function createSprites(R, sheet, imgs, buildGrid, alphaOf2) {
    const items = /* @__PURE__ */ Object.create(null);
    const shut = (n) => /^eyes_(closed|smile)(?:_[01])?$/.test(n);
    const order = (n) => shut(n) ? 1 : n.startsWith("eyes_") ? 0 : OPEN_MOUTHS.has(n) ? 3 : 2;
    const entries2 = Object.entries(sheet.layers).sort((x2, y) => order(x2[0]) - order(y[0]));
    for (const [name, rect] of entries2) {
      const mesh = buildGrid(rect, rig.mesh.spriteCell, alphaOf2(imgs[name]), imgs[name].width);
      const W = [], inner = [];
      for (let k = 0; k < mesh.rest.length / 2; k++) {
        const x2 = mesh.rest[k * 2], y = mesh.rest[k * 2 + 1];
        W.push(baseWeights(x2, y, 0));
        inner.push(name.startsWith("mouth") ? mouthInner(x2, y) : 0);
      }
      const halfEye = name === "eyes_half_0" ? 0 : name === "eyes_half_1" ? 1 : void 0;
      const layer = R.addLayer(name, imgs[name], mesh, { color: [0.4, 1, 0.8, 0.6], halfEye });
      layer.visible = false;
      items[name] = { mesh, W, inner, layer };
    }
    const eyesDrawn = [0, 1].map((i2) => Boolean(items[`eyes_closed_${i2}`] && items[`eyes_half_${i2}`]));
    const mouthShapes = { ...MOUTH_SHAPES };
    if (items.mouth_e) mouthShapes.e = { sprite: "mouth_e", ref: 0.65, width: 1 };
    if (items.mouth_u) mouthShapes.u = { sprite: "mouth_u", ref: 0.75, width: 1 };
    const mouthsDrawn = Object.values(mouthShapes).some((def) => items[def.sprite]);
    const frameFor = (want, i2) => {
      if (want === "eyes_smile" && !items[`eyes_smile_${i2}`]) want = "eyes_closed";
      return want === "open" || items[`${want}_${i2}`] ? want : "open";
    };
    const tmp = [0, 0];
    let lastShape = null;
    const eyeState = [0, 1].map(() => ({ cur: "open", prev: "open", t: 1 }));
    function place2(item, P, phys, squash, width = 1) {
      const r = item.mesh.rest, o = item.mesh.pos;
      for (let k = 0; k < item.W.length; k++) {
        let x2 = r[k * 2];
        let y = r[k * 2 + 1];
        const w = item.inner[k];
        if (w > 0) {
          const line2 = mouthLineY(x2);
          y = line2 + (y - line2) * (1 + (squash - 1) * w);
          x2 = mouthCenterX() + (x2 - mouthCenterX()) * (1 + (width - 1) * w);
        }
        deformBase(x2, y, item.W[k], P, phys, tmp);
        o[k * 2] = tmp[0];
        o[k * 2 + 1] = tmp[1];
      }
    }
    return {
      /**
       * Show / hide and deform the sprites for this frame.
       * Returns which eyes are covered by a sprite, so the layered eye parts can be hidden, and
       * whether a drawing shows the mouth, so the shader mouth can be left out.
       * @param {string | { eyes?: string | null, blink?: boolean, mouth?: string | null } | null} mood
       * Built-in mood or explicit sprite names for a custom expression.
       */
      update(P, phys, dt = 1 / 60, mood = null) {
        for (const it of Object.values(items)) it.layer.visible = false;
        const spec = typeof mood === "string" ? { eyes: EYE_MOODS_DRAWN[mood], mouth: MOUTH_MOODS[mood] } : mood;
        const covered = [false, false];
        const eyes = [
          [P.eyeROpen, P.eyeSmile],
          [P.eyeLOpen, P.eyeSmileL ?? P.eyeSmile]
        ];
        eyes.forEach(([open, smile], i2) => {
          const st = eyeState[i2];
          const drawn = spec?.eyes && items[`${spec.eyes}_${i2}`] ? spec.eyes : null;
          const want = frameFor((drawn && spec.blink === false ? drawn : eyeSprite(open, smile, drawn)) ?? "open", i2);
          if (want !== st.cur) {
            st.prev = st.cur;
            st.cur = want;
            st.t = 0;
          }
          st.t = dt > 0 ? Math.min(1, st.t + dt / EYE_FADE_SEC) : 1;
          const k = sstep3(0, 1, st.t);
          const show = (name, alpha) => {
            if (name === "open" || alpha <= 1e-3) return;
            const it = items[`${name}_${i2}`];
            if (!it) return;
            it.layer.visible = true;
            it.layer.alpha = alpha;
            place2(it, P, phys, 1);
          };
          const rank = (n) => n === "open" ? -1 : shut(n) ? 1 : 0;
          if (st.t >= 1) show(st.cur, 1);
          else if (rank(st.cur) > rank(st.prev)) {
            show(st.prev, 1);
            show(st.cur, k);
          } else {
            show(st.cur, 1);
            show(st.prev, 1 - k);
          }
          covered[i2] = st.cur !== "open" && k >= 0.999;
        });
        const shape = mouthShape(P.mouthOpen, P.mouthForm, lastShape);
        lastShape = shape;
        const def = shape && mouthShapes[shape];
        const mt = def && items[def.sprite];
        const closed = spec?.mouth && items[spec.mouth];
        const showClosed = Boolean(closed && (!mt || P.mouthOpen < MOUTH_OPEN_MIN + 0.04));
        if (showClosed) {
          closed.layer.visible = true;
          closed.layer.alpha = 1;
          place2(closed, P, phys, 1);
        }
        if (mt && !(showClosed && mt === closed)) {
          mt.layer.visible = true;
          mt.layer.alpha = sstep3(MOUTH_OPEN_MIN, MOUTH_OPEN_MIN + 0.04, P.mouthOpen);
          const squash = Math.min(1.1, Math.max(0.5, P.mouthOpen / def.ref));
          place2(mt, P, phys, squash, def.width);
        }
        const legacyClosed = mood === "angry" || mood === "sad";
        const mouthDrawn = showClosed && !legacyClosed || mouthsDrawn && (!def || Boolean(mt));
        return { eyes: covered, mouth: shape, mouthDrawn };
      },
      /** Whether each eye has the closed and half-closed drawings, so the layered eye stays open. */
      eyesDrawn
    };
  }
  return { createSprites, mouthShape, eyeSprite };
}
var EYE_MOODS = {
  angry: "angry",
  angryTalk: "angry",
  sad: "sad",
  sadTalk: "sad",
  surprise: "surprise",
  surprisedTalk: "surprise"
};
var EXTENDED_MOODS = {
  halfLidded: "halfLidded",
  jito: "halfLidded",
  shy: "shy",
  smile: "smile",
  happyTalk: "smile"
};
function eyeMood(overlay, expression) {
  if (overlay && overlay !== "neutral") return EYE_MOODS[overlay] ?? null;
  return (expression && EYE_MOODS[expression]) ?? null;
}
function expressionSpriteSpec(activeCustom, overlayName, motionExpr) {
  if (activeCustom) return { eyes: activeCustom.eyes, blink: activeCustom.blink, mouth: activeCustom.mouth };
  const name = overlayName && overlayName !== "neutral" ? overlayName : motionExpr;
  return Object.hasOwn(EXTENDED_MOODS, name) ? EXTENDED_MOODS[name] : eyeMood(overlayName, motionExpr);
}

// packages/runtime/src/engine/overlays.js
function opaqueRect(alpha, width, height, pad2 = 6) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    const row2 = y * width;
    for (let x2 = 0; x2 < width; x2++) {
      if (alpha[row2 + x2] > 3) {
        if (x2 < x0) x0 = x2;
        if (x2 > x1) x1 = x2;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const left = Math.max(0, x0 - pad2), top = Math.max(0, y0 - pad2);
  return [left, top, Math.min(width, x1 + 1 + pad2) - left, Math.min(height, y1 + 1 + pad2) - top];
}
function createOverlayLayers(renderer, sheet, images, buildGrid, alphaOf2, baseWeights, cell = 16, width, height, crop) {
  const items = /* @__PURE__ */ new Map();
  for (const item of sheet.overlays) {
    const img = images[item.name];
    if (width !== void 0 && img.width !== width || height !== void 0 && img.height !== height) {
      throw new Error(`overlay ${item.name}: image size does not match base.png`);
    }
    const alpha = alphaOf2(img);
    const rect = opaqueRect(alpha, img.width, img.height);
    if (!rect) continue;
    const [rx, ry, rw, rh] = rect;
    const cropped = new Uint8Array(rw * rh);
    for (let y = 0; y < rh; y++) cropped.set(alpha.subarray((ry + y) * img.width + rx, (ry + y) * img.width + rx + rw), y * rw);
    const mesh = buildGrid(rect, cell, cropped, rw);
    const weights = [];
    for (let i2 = 0; i2 < mesh.rest.length; i2 += 2) {
      const w = baseWeights(mesh.rest[i2], mesh.rest[i2 + 1], 0);
      weights.push({ ...w, brow: 0, jaw: 0 });
    }
    const layer = renderer.addLayer(`overlay_${item.name}`, crop(img, rect), mesh);
    layer.visible = false;
    items.set(item.name, { mesh, weights, layer });
  }
  return {
    /** Shows the named overlays and hides the rest. Unknown names are ignored. */
    set(names2) {
      const selected = new Set(names2);
      for (const [name, item] of items) item.layer.visible = selected.has(name);
    },
    update(P, phys, deformBase, out) {
      for (const { mesh, weights, layer } of items.values()) {
        if (!layer.visible) continue;
        for (let i2 = 0; i2 < weights.length; i2++) {
          deformBase(mesh.rest[i2 * 2], mesh.rest[i2 * 2 + 1], weights[i2], P, phys, out);
          mesh.pos[i2 * 2] = out[0];
          mesh.pos[i2 * 2 + 1] = out[1];
        }
      }
    }
  };
}

// packages/runtime/src/engine/lip-sync.ts
function parseLipSyncSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("lipSync: expected an object");
  const raw = input, settings = {};
  for (const key of ["granularity", "openness", "closeSpeed"]) {
    const value = raw[key];
    if (value === void 0) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1)
      throw new RangeError(`lipSync.${key}: expected 0\u20131`);
    settings[key] = value;
  }
  if (raw.preset !== void 0) {
    if (!["calm", "default", "lively", "subtle", "big", "custom"].includes(raw.preset))
      throw new RangeError("lipSync.preset: expected calm, default, lively, subtle, big or custom");
    settings.preset = raw.preset;
  }
  return settings;
}
function resolveLipSync(input = {}, base2 = {
  granularity: 0.5,
  openness: 0.5,
  closeSpeed: 0.5
}) {
  const settings = parseLipSyncSettings(input);
  return {
    granularity: settings.granularity ?? base2.granularity,
    openness: settings.openness ?? base2.openness,
    closeSpeed: settings.closeSpeed ?? base2.closeSpeed
  };
}
var centered = (value, low, center2, high) => value === 0.5 ? center2 : value < 0.5 ? low + (center2 - low) * value * 2 : center2 + (high - center2) * (value - 0.5) * 2;
function lipMotionOptions(settings) {
  return {
    arm: centered(settings.granularity, 0.2, 0.6, 0.9),
    trigger: centered(settings.granularity, 0.65, 0.8, 0.95),
    relax: centered(settings.granularity, 1.5, 5, 12),
    range: centered(settings.granularity, 0.7, 0.3, 0.05),
    risePower: centered(settings.granularity, 0.05, 0.3, 0.8),
    openness: centered(settings.openness, 0.55, 1, 1.25),
    audioRelease: centered(settings.closeSpeed, 6, 32, 45),
    kanaRelease: centered(settings.closeSpeed, 6, 22, 45)
  };
}

// packages/runtime/src/engine/motions.js
var ADDITIVE = /* @__PURE__ */ new Set([
  "angleX",
  "angleY",
  "angleZ",
  "bodyAngleX",
  "bodyAngleZ",
  "armAngle",
  "handAngle",
  "gazeX",
  "gazeY"
]);
var MOTIONS = {
  nod: {
    label: "Nod",
    dur: 1.7,
    tracks: {
      angleY: [[0, 0], [0.32, -13], [0.62, 2], [0.95, -9], [1.3, 1], [1.7, 0]],
      angleZ: [[0, 0], [0.4, -2], [1, -1], [1.7, 0]],
      bodyAngleX: [[0, 0], [0.5, -1.5], [1.7, 0]],
      eyeSmile: [[0, 0], [0.3, 0.45], [1.3, 0.45], [1.7, 0]],
      eyeOpen: [[0, 1], [0.3, 0.72], [1.3, 0.72], [1.7, 1]],
      mouthOpen: [[0, 0], [0.3, 0.12], [1.3, 0.12], [1.7, 0]],
      mouthForm: [[0, 0], [0.3, -0.6], [1.7, -0.3]]
    }
  },
  tilt: {
    label: "Head tilt",
    dur: 2.6,
    tracks: {
      angleZ: [[0, 0], [0.55, 17], [2, 15], [2.6, 0]],
      angleX: [[0, 0], [0.6, 8], [2, 7], [2.6, 0]],
      angleY: [[0, 0], [0.6, 4], [2.6, 0]],
      bodyAngleZ: [[0, 0], [0.8, 3], [2, 3], [2.6, 0]],
      gazeX: [[0, 0], [0.4, 0.5], [2.1, 0.4], [2.6, 0]],
      gazeY: [[0, 0], [0.4, 0.35], [2.1, 0.3], [2.6, 0]],
      browAngle: [[0, 0], [0.5, -0.7], [2.1, -0.6], [2.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [2.1, 0.3], [2.6, 0]]
      // closed mouth: a barely open round mouth read as a squashed blob
    }
  },
  think: {
    label: "Thinking",
    dur: 3.6,
    tracks: {
      angleX: [[0, 0], [0.7, -11], [3, -9], [3.6, 0]],
      angleY: [[0, 0], [0.7, 9], [3, 8], [3.6, 0]],
      angleZ: [[0, 0], [0.8, 6], [3, 5], [3.6, 0]],
      gazeX: [[0, 0], [0.35, -0.8], [3.1, -0.7], [3.6, 0]],
      gazeY: [[0, 0], [0.35, 0.7], [3.1, 0.6], [3.6, 0]],
      handAngle: [[0, 0], [0.6, 3], [3, 3], [3.6, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.3, 0],
        [2.45, 1],
        [2.6, 0],
        [3.6, 0]
      ],
      browY: [[0, 0], [0.6, 0.25], [3, 0.2], [3.6, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3, -0.3], [3.6, 0]],
      mouthForm: [[0, 0], [0.6, 0.4], [3.6, 0]]
    }
  },
  giggle: {
    label: "Chuckle",
    dur: 2.2,
    tracks: {
      eyeOpen: [[0, 1], [0.2, 0], [1.8, 0], [2.2, 1]],
      eyeSmile: [[0, 0], [0.2, 1], [1.8, 1], [2.2, 0]],
      mouthOpen: [[0, 0], [0.2, 0.5], [0.45, 0.32], [0.7, 0.55], [0.95, 0.34], [1.2, 0.5], [1.8, 0.3], [2.1, 0]],
      mouthForm: [[0, 0], [0.2, -0.8], [2.2, -0.2]],
      blush: [[0, 0], [0.3, 0.7], [1.8, 0.7], [2.2, 0.1]],
      angleY: [[0, 0], [0.2, -5], [0.45, -1], [0.7, -6], [0.95, -2], [1.2, -5], [1.6, -2], [2.2, 0]],
      angleZ: [[0, 0], [0.3, -6], [1.8, -5], [2.2, 0]],
      bodyAngleZ: [[0, 0], [0.25, 2], [0.5, -1], [0.75, 2], [1, -1], [1.3, 1.5], [2.2, 0]],
      browY: [[0, 0], [0.3, 0.3], [1.8, 0.3], [2.2, 0]]
    }
  },
  surprise: {
    label: "Surprise",
    dur: 2,
    tracks: {
      angleY: [[0, 0], [0.12, 10], [0.5, 6], [1.5, 5], [2, 0]],
      angleX: [[0, 0], [0.12, -4], [2, 0]],
      bodyAngleX: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]],
      eyeOpen: [[0, 1], [0.1, 1.25], [1.5, 1.2], [2, 1]],
      browY: [[0, 0], [0.1, 1], [1.5, 0.9], [2, 0]],
      mouthOpen: [[0, 0], [0.12, 0.6], [1.4, 0.45], [2, 0]],
      mouthForm: [[0, 0], [0.12, 0.6], [1.5, 0.55], [2, 0]],
      // o
      armAngle: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]]
    }
  },
  shy: {
    label: "Shy",
    dur: 3.2,
    tracks: {
      angleX: [[0, 0], [0.6, 14], [2.6, 12], [3.2, 0]],
      angleY: [[0, 0], [0.6, -9], [2.6, -8], [3.2, 0]],
      angleZ: [[0, 0], [0.7, -8], [2.6, -7], [3.2, 0]],
      gazeX: [[0, 0], [0.3, 0.8], [1.6, 0.8], [1.9, -0.3], [2.2, 0.8], [2.8, 0.6], [3.2, 0]],
      gazeY: [[0, 0], [0.3, -0.5], [2.8, -0.4], [3.2, 0]],
      eyeOpen: [[0, 1], [0.5, 0.75], [2.7, 0.75], [3.2, 1]],
      eyeSmile: [[0, 0], [0.5, 0.5], [2.7, 0.5], [3.2, 0]],
      blush: [[0, 0], [0.8, 1], [2.7, 1], [3.2, 0]],
      browAngle: [[0, 0], [0.5, -0.6], [2.7, -0.5], [3.2, 0]],
      mouthForm: [[0, 0], [0.5, -0.4], [3.2, 0]],
      handAngle: [[0, 0], [0.8, 4], [2.6, 4], [3.2, 0]]
    }
  },
  no: {
    label: "Shake head",
    dur: 1.9,
    tracks: {
      angleX: [[0, 0], [0.2, 13], [0.45, -13], [0.7, 12], [0.95, -10], [1.2, 5], [1.5, 0]],
      angleY: [[0, 0], [0.2, -3], [1.3, -3], [1.9, 0]],
      bodyAngleX: [[0, 0], [0.3, 1.5], [0.6, -1.5], [0.9, 1], [1.3, 0]],
      eyeOpen: [[0, 1], [0.15, 0], [1.4, 0], [1.9, 1]],
      eyeSmile: [[0, 0], [0.15, 1], [1.4, 1], [1.9, 0]],
      // closed mouth while shaking the head
      browAngle: [[0, 0], [0.2, -0.5], [1.4, -0.5], [1.9, 0]]
    }
  },
  wink: {
    label: "Wink",
    dur: 2,
    tracks: {
      angleZ: [[0, 0], [0.35, -13], [1.5, -12], [2, 0]],
      angleX: [[0, 0], [0.35, 9], [1.5, 8], [2, 0]],
      bodyAngleZ: [[0, 0], [0.5, -2], [1.5, -2], [2, 0]],
      eyeOpenL: [[0, 1], [0.25, 1], [0.4, 0], [1.4, 0], [1.6, 1]],
      eyeSmileL: [[0, 0], [0.3, 1], [1.5, 1], [1.7, 0]],
      mouthOpen: [[0, 0], [2, 0]],
      // wink with a closed smile
      mouthForm: [[0, 0], [0.35, -0.8], [2, 0]],
      blush: [[0, 0], [0.4, 0.5], [1.6, 0.5], [2, 0]]
    }
  },
  greet: {
    label: "Greeting",
    dur: 2.6,
    tracks: {
      angleY: [[0, 0], [0.7, -18], [1.2, -17], [1.9, 2], [2.6, 0]],
      bodyAngleX: [[0, 0], [0.8, 2], [1.8, 0]],
      bodyAngleZ: [[0, 0], [0.8, 1.5], [2, 0]],
      armAngle: [[0, 0], [0.8, 3], [2, 0]],
      eyeOpen: [[0, 1], [0.5, 0], [1.4, 0], [1.8, 1]],
      eyeSmile: [[0, 0], [0.5, 1], [1.6, 1], [2.3, 0.4], [2.6, 0]],
      mouthOpen: [[0, 0], [1.6, 0], [1.8, 0.3], [2.3, 0.2], [2.6, 0]],
      mouthForm: [[0, 0], [1.6, -0.8], [2.6, -0.3]],
      blush: [[0, 0], [1.6, 0.3], [2.6, 0]]
    }
  }
};
var IDLE_MOTIONS = {
  lookAround: {
    label: "Look around",
    dur: 5.2,
    idle: true,
    tracks: {
      gazeX: [[0, 0], [0.25, -0.85], [1.5, -0.8], [1.8, 0.1], [2.1, 0.85], [3.4, 0.8], [3.7, 0], [5.2, 0]],
      gazeY: [[0, 0], [0.25, 0.15], [1.8, 0.25], [2.1, 0.1], [3.7, 0], [5.2, 0]],
      angleX: [[0, 0], [0.7, -20], [1.6, -18], [2.5, 19], [3.5, 17], [4.4, 0], [5.2, 0]],
      angleY: [[0, 0], [0.7, 3], [1.8, 5], [2.5, 3], [4.4, 0]],
      angleZ: [[0, 0], [0.8, 4], [1.8, 0], [2.6, -4], [4.4, 0]],
      bodyAngleX: [[0, 0], [1, -4], [2.8, 4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [1, 1.5], [2.8, -1.5], [4.6, 0]],
      handAngle: [[0, 0], [1, -2], [2.8, 2], [4.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [3.6, 0.3], [4.4, 0]],
      // curious: a quick inhale, held while looking, let out at the end
      breath: [[0, 0.2], [0.6, 0.85], [3.6, 0.7], [4.6, 0], [5.2, 0.1]]
    }
  },
  glance: {
    label: "Side glance",
    dur: 4.6,
    idle: true,
    tracks: {
      gazeX: [[0, 0], [0.18, 0.9], [2.6, 0.85], [2.9, 0.15], [3.2, 0], [4.6, 0]],
      gazeY: [[0, 0], [0.18, 0.4], [2.6, 0.35], [3.2, 0]],
      angleX: [[0, 0], [0.6, 13], [2.6, 11], [3.6, 0]],
      angleY: [[0, 0], [0.6, 6], [2.6, 5], [3.6, 0]],
      angleZ: [[0, 0], [0.7, -5], [2.6, -4], [3.6, 0]],
      bodyAngleX: [[0, 0], [1, 2.5], [2.8, 2], [4, 0]],
      eyeOpen: [[0, 1], [0.3, 1.06], [2.5, 1.05], [2.8, 0.85], [3.4, 1]],
      browY: [[0, 0], [0.4, 0.4], [2.5, 0.35], [3.4, 0]],
      browAngle: [[0, 0], [0.4, -0.2], [2.5, -0.2], [3.4, 0]],
      breath: [[0, 0], [0.5, 0.6], [2.6, 0.55], [3.8, 0], [4.6, 0.3]]
    }
  },
  sway: {
    label: "Sway",
    dur: 7,
    idle: true,
    tracks: {
      bodyAngleZ: [[0, 0], [1.6, 6], [3.4, -6], [5.2, 5], [7, 0]],
      bodyAngleX: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2.5], [7, 0]],
      angleZ: [[0, 0], [1.8, -10], [3.6, 10], [5.4, -8], [7, 0]],
      angleX: [[0, 0], [1.8, 6], [3.6, -6], [5.4, 5], [7, 0]],
      angleY: [[0, 0], [0.9, 3], [1.8, 0], [2.7, 3], [3.6, 0], [4.5, 3], [5.4, 0], [7, 0]],
      armAngle: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2], [7, 0]],
      handAngle: [[0, 0], [1.8, -4], [3.6, 4], [5.4, -3], [7, 0]],
      gazeX: [[0, 0], [1.8, -0.3], [3.6, 0.3], [5.4, -0.2], [7, 0]],
      eyeOpen: [[0, 1], [0.8, 0.82], [6.2, 0.82], [7, 1]],
      eyeSmile: [[0, 0], [0.8, 0.35], [6.2, 0.35], [7, 0]],
      // slow, even breaths in time with the sway
      breath: [[0, 0], [0.9, 1], [1.8, 0], [2.7, 1], [3.6, 0], [4.5, 1], [5.4, 0], [6.3, 0.8], [7, 0]]
    }
  },
  sigh: {
    label: "Sigh",
    dur: 5.6,
    idle: true,
    tracks: {
      breath: [[0, 0], [1.3, 1.25], [1.9, 1.25], [3.6, 0], [5.6, 0]],
      angleY: [[0, 0], [1.3, 9], [1.9, 9], [3.3, -9], [4.6, -6], [5.6, 0]],
      angleZ: [[0, 0], [1.3, -3], [3.3, 5], [5.6, 0]],
      bodyAngleX: [[0, 0], [1.3, -2.5], [3.3, 2.5], [5.6, 0]],
      bodyAngleZ: [[0, 0], [1.9, 1], [3.3, -1.5], [5.6, 0]],
      armAngle: [[0, 0], [1.3, -2.5], [3.3, 2], [5.6, 0]],
      gazeY: [[0, 0], [1.2, 0.4], [2, 0.3], [3.2, -0.4], [4.8, -0.2], [5.6, 0]],
      eyeOpen: [[0, 1], [1, 0.95], [1.9, 0.6], [3.4, 0.6], [4.6, 0.78], [5.6, 1]],
      browY: [[0, 0], [1.3, 0.35], [3.2, -0.2], [5.6, 0]],
      browAngle: [[0, 0], [1.9, -0.4], [4.6, -0.35], [5.6, 0]]
    }
  },
  doze: {
    label: "Drowsy",
    dur: 7.2,
    idle: true,
    tracks: {
      eyeOpen: [[0, 1], [1.8, 0.78], [3.2, 0.62], [4.5, 0.55], [4.75, 1.1], [5.6, 1.05], [7.2, 1]],
      angleY: [[0, 0], [1.8, -6], [3.2, -9], [4.5, -17], [4.75, 5], [5.6, 2], [7.2, 0]],
      angleZ: [[0, 0], [2, 4], [4.5, 10], [4.75, -2], [7.2, 0]],
      angleX: [[0, 0], [4.5, -4], [4.75, 3], [5.4, -6], [6.2, 5], [7.2, 0]],
      bodyAngleZ: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      bodyAngleX: [[0, 0], [4.5, 2], [4.8, -1.5], [7.2, 0]],
      armAngle: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      handAngle: [[0, 0], [4.5, 5], [4.8, -1], [7.2, 0]],
      gazeY: [[0, 0], [4.5, -0.4], [4.75, 0.2], [7.2, 0]],
      gazeX: [[0, 0], [4.8, 0], [5.3, -0.6], [6.1, 0.6], [6.8, 0]],
      browY: [[0, 0], [4.5, -0.35], [4.75, 0.8], [5.8, 0.3], [7.2, 0]],
      // long, slow, deepening breaths; a sharp inhale on waking
      breath: [[0, 0], [1.1, 0.7], [2.6, 0], [3.8, 0.6], [4.5, 0.2], [4.8, 1.1], [6, 0.2], [7.2, 0]]
    }
  },
  stretch: {
    label: "Stretch",
    dur: 6.2,
    idle: true,
    tracks: {
      angleZ: [[0, 0], [1.3, -22], [2.3, -21], [3.8, 20], [4.8, 19], [6.2, 0]],
      angleY: [[0, 0], [1.3, 5], [2.3, 7], [3.1, -3], [3.8, 5], [4.8, 6], [6.2, 0]],
      angleX: [[0, 0], [1.3, -5], [3.8, 5], [6.2, 0]],
      bodyAngleZ: [[0, 0], [1.3, 4], [3.8, -4], [6.2, 0]],
      bodyAngleX: [[0, 0], [1.3, -2], [3.8, 2], [6.2, 0]],
      armAngle: [[0, 0], [1.3, 2], [3.8, -2], [6.2, 0]],
      eyeOpen: [[0, 1], [0.8, 0.62], [4.9, 0.62], [5.6, 1]],
      browAngle: [[0, 0], [1, -0.3], [4.9, -0.3], [5.8, 0]],
      breath: [[0, 0], [1.3, 1.1], [2.3, 0.9], [3.1, 0.2], [3.8, 1.1], [4.8, 0.9], [6.2, 0]]
    }
  },
  lean: {
    label: "Peek",
    dur: 4.8,
    idle: true,
    tracks: {
      bodyAngleX: [[0, 0], [0.9, 6], [3.4, 6], [4.4, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      angleX: [[0, 0], [0.9, 9], [2, 7], [2.6, 10], [3.4, 8], [4.4, 0]],
      angleY: [[0, 0], [0.9, -6], [3.4, -5], [4.4, 0]],
      angleZ: [[0, 0], [0.9, 10], [2.2, 12], [3.4, 9], [4.4, 0]],
      armAngle: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      handAngle: [[0, 0], [0.9, 3], [3.4, 3], [4.4, 0]],
      gazeY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      gazeX: [[0, 0], [1.5, 0], [1.8, -0.3], [2.3, 0.2], [2.8, 0], [4.2, 0]],
      eyeOpen: [[0, 1], [0.6, 1.1], [3.4, 1.08], [4.2, 1]],
      browY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3.4, -0.3], [4.2, 0]],
      blush: [[0, 0], [1.2, 0.25], [3.4, 0.25], [4.4, 0]],
      breath: [[0, 0], [0.8, 0.8], [3.4, 0.6], [4.4, 0], [4.8, 0.2]]
    }
  },
  hum: {
    label: "Listen",
    dur: 5.6,
    idle: true,
    tracks: {
      angleY: [[0, 0], [0.45, -5], [0.9, 2], [1.35, -5], [1.8, 2], [2.25, -5], [2.7, 2], [3.15, -5], [3.6, 2], [4.05, -4], [4.8, 0]],
      angleZ: [[0, 0], [0.9, 8], [1.8, -8], [2.7, 8], [3.6, -8], [4.6, 0]],
      angleX: [[0, 0], [0.9, 4], [1.8, -4], [2.7, 4], [3.6, -4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [1.8, 3], [2.7, -3], [3.6, 3], [4.6, 0]],
      bodyAngleX: [[0, 0], [1.8, 2], [3.6, -2], [4.8, 0]],
      handAngle: [[0, 0], [0.9, 3], [1.8, -3], [2.7, 3], [3.6, -3], [4.6, 0]],
      fingerTap: [[0, 0], [0.45, 1], [0.9, 0], [1.35, 1], [1.8, 0], [2.25, 1], [2.7, 0], [3.15, 1], [3.6, 0], [5.6, 0]],
      gazeX: [[0, 0], [0.9, 0.3], [1.8, -0.3], [2.7, 0.3], [3.6, -0.3], [4.6, 0]],
      eyeOpen: [[0, 1], [0.4, 0.72], [4.6, 0.72], [5.3, 1]],
      eyeSmile: [[0, 0], [0.4, 0.55], [4.6, 0.55], [5.3, 0]],
      blush: [[0, 0], [0.8, 0.3], [4.6, 0.3], [5.6, 0]],
      browY: [[0, 0], [0.5, 0.25], [4.6, 0.25], [5.4, 0]],
      breath: [[0, 0], [0.9, 0.9], [1.8, 0.2], [2.7, 0.9], [3.6, 0.2], [4.6, 0.8], [5.6, 0]]
    }
  },
  tap: {
    label: "Tap",
    dur: 5,
    idle: true,
    tracks: {
      gazeX: [[0, 0], [0.3, -0.6], [2.2, -0.5], [2.5, -0.1], [2.8, -0.6], [4.2, -0.5], [4.7, 0]],
      gazeY: [[0, 0], [0.3, 0.55], [4.2, 0.5], [4.7, 0]],
      angleX: [[0, 0], [0.8, -11], [2.4, -9], [3, -12], [4.2, -10], [5, 0]],
      angleY: [[0, 0], [0.8, 8], [4.2, 7], [5, 0]],
      angleZ: [[0, 0], [0.8, 6], [2.4, 4], [3, 7], [4.2, 5], [5, 0]],
      bodyAngleX: [[0, 0], [1, -2], [4.2, -2], [5, 0]],
      handAngle: [[0, 0], [0.8, 3], [4.2, 3], [5, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.6, 0],
        [2.75, 1],
        [2.9, 0],
        [3.1, 1],
        [3.25, 0],
        [5, 0]
      ],
      browY: [[0, 0], [0.6, 0.3], [4.2, 0.25], [5, 0]],
      browAngle: [[0, 0], [0.6, -0.35], [4.2, -0.3], [5, 0]],
      eyeOpen: [[0, 1], [0.6, 0.9], [4.2, 0.9], [5, 1]],
      breath: [[0, 0], [0.8, 0.7], [2.2, 0.4], [3.2, 0.8], [4.4, 0], [5, 0.2]]
    }
  },
  readNote: {
    label: "Read script",
    dur: 2.6,
    idle: true,
    tracks: {
      // a quick look down at the notes on the desk and back to the camera
      gazeY: [[0, 0], [0.2, -0.85], [1.5, -0.8], [1.75, 0], [2.6, 0]],
      gazeX: [[0, 0], [0.2, -0.15], [1.5, -0.1], [1.75, 0]],
      angleY: [[0, 0], [0.45, -9], [1.5, -8], [2, 1], [2.6, 0]],
      angleZ: [[0, 0], [0.5, 2], [1.6, 2], [2.6, 0]],
      eyeOpen: [[0, 1], [0.3, 0.78], [1.5, 0.78], [1.75, 1]],
      breath: [[0, 0.3], [0.8, 0.5], [1.8, 0.2], [2.6, 0.4]]
    }
  },
  waiting: {
    label: "Fidget",
    dur: 6.4,
    idle: true,
    tracks: {
      // shifts her weight, checks the viewer, looks away, shifts back
      bodyAngleZ: [[0, 0], [0.9, 5], [2.4, 4], [3.3, -5], [5.2, -4], [6.4, 0]],
      bodyAngleX: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      angleZ: [[0, 0], [1, -6], [2.4, -4], [3.4, 6], [5.2, 5], [6.4, 0]],
      angleX: [[0, 0], [1.2, -8], [2.2, 2], [3.6, 12], [5, 10], [6.2, 0]],
      angleY: [[0, 0], [1.2, -3], [2.2, 2], [3.6, -2], [6.2, 0]],
      armAngle: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      handAngle: [[0, 0], [1.2, 3], [3.4, -3], [6.4, 0]],
      fingerTap: [[0, 0], [4.2, 0], [4.35, 1], [4.5, 0], [4.7, 1], [4.85, 0], [6.4, 0]],
      gazeX: [[0, 0], [0.9, -0.7], [1.9, -0.6], [2.1, 0], [2.7, 0], [2.9, 0.8], [5, 0.7], [5.4, 0], [6.4, 0]],
      gazeY: [[0, 0], [0.9, -0.2], [2.1, 0], [2.9, 0.3], [5.4, 0]],
      eyeOpen: [[0, 1], [2, 1], [2.2, 1.06], [2.8, 1.05], [3.1, 0.85], [5.4, 0.85], [6.2, 1]],
      browAngle: [[0, 0], [0.9, -0.35], [2, -0.35], [2.3, 0], [3.1, -0.4], [5.4, -0.35], [6.4, 0]],
      browY: [[0, 0], [2.2, 0.4], [2.8, 0.35], [3.2, 0], [6.4, 0]],
      breath: [[0, 0.3], [0.9, 0.8], [2, 0.3], [2.6, 0.9], [3.4, 0.2], [4.4, 0.8], [5.6, 0], [6.4, 0.2]]
    }
  },
  spaceOut: {
    label: "Daydream",
    dur: 7.4,
    idle: true,
    tracks: {
      // gaze drifts up and away, breaths get slow and long, one slow blink
      gazeX: [[0, 0], [1.4, -0.55], [4.8, -0.6], [5.6, 0.1], [7, 0]],
      gazeY: [[0, 0], [1.4, 0.6], [4.8, 0.55], [5.6, 0], [7, 0]],
      angleX: [[0, 0], [2, -9], [4.8, -10], [6, 2], [7.4, 0]],
      angleY: [[0, 0], [2, 7], [4.8, 8], [6, -2], [7.4, 0]],
      angleZ: [[0, 0], [2, 9], [4.8, 11], [6, 2], [7.4, 0]],
      bodyAngleZ: [[0, 0], [2.2, 3], [4.8, 3.5], [6.4, 0]],
      bodyAngleX: [[0, 0], [2.2, -2], [4.8, -2], [6.4, 0]],
      handAngle: [[0, 0], [2.2, 4], [4.8, 5], [6.4, 0]],
      armAngle: [[0, 0], [2.2, 2], [4.8, 2], [6.4, 0]],
      eyeOpen: [[0, 1], [1.4, 0.8], [3, 0.8], [3.35, 0.56], [3.8, 0.8], [4.8, 0.8], [5.6, 1.04], [6.4, 1]],
      browY: [[0, 0], [1.6, 0.15], [4.8, 0.15], [5.6, 0.35], [6.6, 0]],
      breath: [[0, 0], [1.6, 0.9], [3.4, 0], [5, 0.9], [6.2, 0.1], [7.4, 0]]
    }
  }
};
function sampleTrack(keys2, t) {
  if (t <= keys2[0][0]) return keys2[0][1];
  const n = keys2.length - 1;
  if (t >= keys2[n][0]) return keys2[n][1];
  let i2 = 0;
  while (t > keys2[i2 + 1][0]) i2++;
  const [t0, v0] = keys2[i2], [t1, v1] = keys2[i2 + 1];
  const tan = (j) => j <= 0 || j >= n ? 0 : (keys2[j + 1][1] - keys2[j - 1][1]) / (keys2[j + 1][0] - keys2[j - 1][0]);
  const h = t1 - t0, u = (t - t0) / h;
  const m0 = tan(i2) * h, m1 = tan(i2 + 1) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

// packages/runtime/src/engine/kana.js
var VOWELS = {
  a: { open: 0.9, form: 0, label: "\u3042" },
  i: { open: 0.5, form: -0.85, label: "\u3044" },
  u: { open: 0.4, form: 0.9, label: "\u3046" },
  e: { open: 0.62, form: -0.4, label: "\u3048" },
  o: { open: 0.75, form: 0.6, label: "\u304A" },
  n: { open: 0, form: null, label: "\u3093" }
  // closes with the previous shape
};
var ROWS = {
  a: "\u3042\u304B\u3055\u305F\u306A\u306F\u307E\u3084\u3089\u308F\u304C\u3056\u3060\u3070\u3071\u3041",
  i: "\u3044\u304D\u3057\u3061\u306B\u3072\u307F\u308A\u304E\u3058\u3062\u3073\u3074\u3043",
  u: "\u3046\u304F\u3059\u3064\u306C\u3075\u3080\u3086\u308B\u3050\u305A\u3065\u3076\u3077\u3045\u3094",
  e: "\u3048\u3051\u305B\u3066\u306D\u3078\u3081\u308C\u3052\u305C\u3067\u3079\u307A\u3047",
  o: "\u304A\u3053\u305D\u3068\u306E\u307B\u3082\u3088\u308D\u3092\u3054\u305E\u3069\u307C\u307D\u3049"
};
var VOWEL_OF = {};
for (const [v, chars] of Object.entries(ROWS)) for (const c of chars) VOWEL_OF[c] = v;
var LIPS_CLOSE = /* @__PURE__ */ new Set([..."\u307E\u307F\u3080\u3081\u3082\u3070\u3073\u3076\u3079\u307C\u3071\u3074\u3077\u307A\u307D"]);
var PLAIN_VOWEL = /* @__PURE__ */ new Set([..."\u3042\u3044\u3046\u3048\u304A\u3041\u3043\u3045\u3047\u3049"]);
var SMALL_Y = { \u3083: "a", \u3085: "u", \u3087: "o" };
var PAUSE = /* @__PURE__ */ new Set([..."\u3001\u3002\uFF0C\uFF0E,.\uFF01\uFF1F!? \u3000\u2026"]);
var toHiragana = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
function kanaToMoras(text, mora = 0.14) {
  const out = [];
  for (const c of toHiragana(text)) {
    const last2 = out[out.length - 1];
    if (SMALL_Y[c] && last2) {
      last2.vowel = SMALL_Y[c];
      continue;
    }
    if (c === "\u30FC" && last2) {
      last2.dur += mora;
      continue;
    }
    if (c === "\u3063") {
      out.push({ vowel: "n", dur: mora * 0.8, onset: null });
      continue;
    }
    if (c === "\u3093") {
      out.push({ vowel: "n", dur: mora, onset: null });
      continue;
    }
    if (PAUSE.has(c)) {
      out.push({ vowel: "n", dur: mora * 2.2, onset: null });
      continue;
    }
    const v = VOWEL_OF[c];
    if (!v) continue;
    out.push({ vowel: v, dur: mora, onset: LIPS_CLOSE.has(c) ? "lips" : PLAIN_VOWEL.has(c) ? null : "consonant" });
  }
  return out;
}
function sampleMoras(moras, t, granularity = 0.5) {
  if (granularity !== 0.5) return sampleGroupedMoras(moras, t, granularity);
  let start = 0;
  for (const m of moras) {
    if (t < start + m.dur) {
      const x2 = (t - start) / m.dur;
      const v = VOWELS[m.vowel];
      const onset = m.onset === "lips" ? 0.05 : m.onset === "consonant" ? 0.45 : 1;
      const k = x2 < 0.35 ? onset + (1 - onset) * (x2 / 0.35) : 1;
      return { open: v.open * k, form: v.form, vowel: m.vowel };
    }
    start += m.dur;
  }
  return null;
}
function sampleGroupedMoras(moras, t, granularity) {
  const groupSeconds = granularity < 0.5 ? (0.5 - granularity) * 0.72 : 0;
  let start = 0, groupDuration = 0, groupVowel = null;
  for (const m of moras) {
    let vowel = m.vowel;
    if (m.vowel === "n") {
      if (groupSeconds && m.dur <= 0.2 && groupVowel) vowel = groupVowel;
      else {
        groupDuration = 0;
        groupVowel = null;
      }
    } else {
      if (!groupVowel || groupDuration >= groupSeconds) {
        groupVowel = m.vowel;
        groupDuration = 0;
      }
      groupDuration += m.dur;
      if (groupSeconds) vowel = groupVowel;
    }
    if (t < start + m.dur) {
      const v = VOWELS[vowel];
      const original = m.onset === "lips" ? 0.05 : m.onset === "consonant" ? 0.45 : 1;
      const onset = granularity < 0.5 ? 1 - (1 - original) * granularity * 2 : original * (2 - granularity * 2);
      const attack = Math.min(m.dur * 0.35, 0.05), x2 = (t - start) / attack;
      return { open: v.open * (x2 < 1 ? onset + (1 - onset) * x2 : 1), form: v.form, vowel };
    }
    start += m.dur;
  }
  return null;
}

// packages/runtime/src/engine/motion.js
var ALL_MOTIONS = { ...MOTIONS, ...IDLE_MOTIONS };
var IDLE_GAIN = { amp: 1, stiff: 1.8 };
var IDLE_SCALED = /^(angle|bodyAngle|armAngle|handAngle)/;
var FACE_TRACKS = /* @__PURE__ */ new Set([
  "eyeOpen",
  "eyeOpenL",
  "eyeSmileL",
  "eyeSmile",
  "mouthOpen",
  "mouthForm",
  "blush",
  "browY",
  "browAngle"
]);
var sstep2 = (a, b, x2) => {
  const t = Math.min(1, Math.max(0, (x2 - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function noise(t, seed) {
  const i2 = Math.floor(t), f = t - i2;
  const h = (n) => {
    const x2 = Math.sin((n + seed * 57.3) * 127.1) * 43758.5453;
    return x2 - Math.floor(x2);
  };
  const u = f * f * (3 - 2 * f);
  return (h(i2) * (1 - u) + h(i2 + 1) * u) * 2 - 1;
}
var fbm = (t, s) => noise(t, s) * 0.7 + noise(t * 2.3, s + 9) * 0.3;
var clamp3 = (v, a, b) => Math.max(a, Math.min(b, v));
function resetVowelSwitch(hints) {
  hints.switchVowel = null;
  hints.switchTime = hints.switchWeight = hints.switchGap = 0;
}
function advanceVowelSwitch(hints, dt) {
  const { sample, confidence } = hints;
  if (sample && sample === hints.locked && confidence >= 0.55) {
    resetVowelSwitch(hints);
    return;
  }
  if (!sample || sample === hints.locked) {
    if (hints.switchVowel && (hints.switchGap += dt) > 0.05) resetVowelSwitch(hints);
    return;
  }
  if (sample !== hints.switchVowel) {
    resetVowelSwitch(hints);
    hints.switchVowel = sample;
  }
  hints.switchGap = 0;
  hints.switchTime += dt;
  hints.switchWeight += dt * confidence;
  if (hints.switchTime >= 0.15 && hints.switchWeight >= 0.45 * hints.switchTime) {
    hints.locked = sample;
    resetVowelSwitch(hints);
  }
}
var EXPRESSIONS = {
  normal: { label: "Neutral", p: {} },
  smile: { label: "Smile", p: { eyeOpen: 0, eyeSmile: 1, blush: 0.35, browY: 0.2 } },
  shy: { label: "Blush", p: { eyeOpen: 0.78, eyeSmile: 0.5, blush: 1, browAngle: -0.5, browY: -0.1, glance: [0.7, 0.35] } },
  jito: { label: "Half-lidded", p: { eyeOpen: 0.5, browY: -0.5, browAngle: 0.6 } },
  surprise: { label: "Surprise", p: { eyeOpen: 1.22, browY: 1, mouthOpen: 0.6, mouthForm: 0.6 } },
  wink: { label: "Wink", p: { eyeOpenL: 0, eyeSmileL: 1, blush: 0.3 } },
  // talking faces for AITuber OnAir emotion tags: eyes stay mostly open (closed / ^^ eyes are
  // what a single image fakes worst, and they would stay shut for a whole sentence)
  happyTalk: { label: "happy", p: { eyeOpen: 0.8, eyeSmile: 0.45, blush: 0.35, browY: 0.25, mouthForm: -0.5 } },
  sadTalk: { label: "sad", p: { eyeOpen: 0.78, browAngle: -0.8, browY: -0.2, mouthForm: 0.3, glance: [0, -0.35] } },
  angryTalk: { label: "angry", p: { eyeOpen: 0.72, browAngle: 0.85, browY: -0.55, mouthForm: 0.2 } },
  surprisedTalk: { label: "surprised", p: { eyeOpen: 1.18, browY: 0.9, mouthForm: 0.9 } },
  relaxedTalk: { label: "relaxed", p: { eyeOpen: 0.82, eyeSmile: 0.35, blush: 0.15, browY: 0.1 } }
};
var EMOTIONS = {
  happy: ["happyTalk", "nod"],
  sad: ["sadTalk", "sigh"],
  angry: ["angryTalk", "no"],
  surprised: ["surprisedTalk", "surprise"],
  relaxed: ["relaxedTalk", "sway"],
  neutral: ["normal", null]
};
var SPRINGS = {
  gazeX: [260, 0.9],
  gazeY: [260, 0.9],
  angleX: [55, 0.72],
  angleY: [55, 0.72],
  angleZ: [45, 0.75],
  bodyAngleX: [14, 0.9],
  bodyAngleZ: [12, 0.9],
  weightShift: [14, 0.9],
  armAngle: [20, 0.85],
  handAngle: [30, 0.8]
};
function weightTransfer(t) {
  const duration = 0.9, phase = (t + duration / 2) % 5;
  const start = phase < 2.5 ? -0.7 : 0.7, end = -start, local = phase % 2.5;
  if (local >= duration) return end;
  const u = local / duration, s = u * u * u * (10 + u * (-15 + 6 * u));
  return start + (end - start) * s;
}
var Motion = class {
  /** @param {number[]} gazeCenter @param {boolean} [planted] @param {import('../rig/types').Rig|null} [armRig] */
  constructor(gazeCenter, planted = false, armRig = null) {
    this.armRig = armRig;
    this.armFollow = 0;
    this.armVelocity = 0;
    this.planted = planted;
    this.mode = "auto";
    this.P = Object.fromEntries(PARAMS.map((p) => [p.id, p.def]));
    this.manual = { ...this.P };
    this.cur = { ...this.P };
    this.vel = Object.fromEntries(PARAMS.map((p) => [p.id, 0]));
    this.expr = "normal";
    this.exprMix = {};
    this.t = 0;
    this.blink = { t: 0, start: 1.5, double: false };
    this.gaze = { x: 0, y: 0, next: 0 };
    this.tap = { next: 4, until: -1 };
    this.pointer = null;
    this.faceCenter = [...gazeCenter];
    this.lipOpen = null;
    this.lipForm = 0;
    this.speaking = false;
    this.voice = 0;
    this.mouth = 0;
    this.vowel = "a";
    this.vowelForm = 0;
    this.lipSync = resolveLipSync();
    this.lipMotion = lipMotionOptions(this.lipSync);
    this.syllableArmed = true;
    this.vowelVoteTime = 0;
    this.voiceHints = null;
    this.voicePeak = 0;
    this.voiceTrough = 0;
    this.kana = null;
    this.lipHold = null;
    this.emotionUntil = 0;
    this.talkGain = 1;
    this.play = null;
    this.autoMotion = true;
    this.nextAuto = 14;
    this.autoIdle = true;
    this.nextIdle = 3;
    this.lastAuto = null;
    this.onMotion = null;
  }
  setExpression(k) {
    this.expr = k;
  }
  hasMotion(id) {
    return id in ALL_MOTIONS;
  }
  // ---- speech (driven from outside, e.g. by the TTS audio analyser) ----
  setVoiceLevel(v) {
    this.voice = Math.min(1, Math.max(0, Number(v) || 0));
  }
  /** @param {VoiceVowel | null} vowel */
  setVoiceVowel(vowel, confidence = 1) {
    if (vowel === null) {
      if (this.voiceHints && !this.kana && !this.lipHold) this.vowelForm = VOWELS[this.vowel].form;
      this.voiceHints = null;
      return;
    }
    if (vowel !== "a" && vowel !== "i" && vowel !== "u" && vowel !== "e" && vowel !== "o") return;
    const hints = this.voiceHints ??= {
      sample: null,
      confidence: 0,
      locked: null,
      votes: { a: 0, i: 0, u: 0, e: 0, o: 0 },
      switchVowel: null,
      switchTime: 0,
      switchWeight: 0,
      switchGap: 0
    };
    hints.confidence = Number.isNaN(confidence) ? 0 : clamp3(confidence, 0, 1);
    hints.sample = hints.confidence >= 0.25 ? vowel : null;
  }
  getVoiceVowel() {
    return this.speaking && this.voice >= 0.035 && !this.kana && !this.lipHold ? this.voiceHints?.locked ?? null : null;
  }
  setLipSync(settings) {
    this.lipSync = resolveLipSync(settings, this.lipSync);
    this.lipMotion = lipMotionOptions(this.lipSync);
  }
  setSpeaking(on) {
    if (on === this.speaking) return;
    this.speaking = !!on;
    if (!on) {
      this.emotionUntil = this.t + 1.2;
      this.voice = 0;
    }
  }
  /** `playMotion: false` changes only the face (a caller that picks motions itself). */
  setEmotion(tag, { playMotion = true } = {}) {
    const e = EMOTIONS[tag] ?? EMOTIONS.neutral;
    this.expr = e[0];
    this.emotionUntil = Infinity;
    if (e[1] && playMotion) this.playMotion(e[1]);
  }
  /** Mouth shapes from kana text, without audio (preview / tuning). */
  /** @param {string} text @param {{ speed?: number, loop?: boolean }} [options] */
  speakKana(text, { speed, loop = false } = {}) {
    this.lipHold = null;
    const moras = kanaToMoras(text, speed === void 0 ? 0.14 : 1 / clamp3(Number(speed) || 7, 4, 12));
    this.kana = moras.length ? { moras, t: 0, loop, duration: moras.reduce((sum, m) => sum + m.dur, 0) } : null;
  }
  holdMouth(vowel) {
    this.kana = null;
    this.lipHold = Object.hasOwn(VOWELS, vowel) ? vowel : null;
  }
  stopLipSync() {
    this.kana = null;
    this.lipHold = null;
    this.lipOpen = null;
    this.mouth = 0;
  }
  getLipSyncState() {
    return { active: this.kana !== null || this.lipHold !== null, open: this.P.mouthOpen, form: this.P.mouthForm };
  }
  // Mouth from the TTS loudness. A volume signal has no vowel information, so each syllable
  // (the voice dipping and rising again) gets one vowel at random, weighted towards a, and
  // keeps it until the next syllable: the drawn mouths must not change shape mid-syllable.
  // Syllables are found relative to the recent peak (not an absolute level), and the mouth
  // is scaled by where the voice sits between the recent trough and peak, so it closes in
  // the dip before each mora even when a loud voice never gets quiet.
  speechMouth(dt) {
    if (this.kana || this.lipHold) {
      let m;
      if (this.lipHold) m = VOWELS[this.lipHold];
      else {
        this.kana.t += dt;
        if (this.kana.loop) this.kana.t %= this.kana.duration;
        m = sampleMoras(this.kana.moras, this.kana.t, this.lipSync.granularity);
      }
      if (!m) {
        this.kana = null;
        return this.mouth > 0.01 ? [this.mouth *= this.lipSync.closeSpeed === 0.5 ? 0.6 : Math.exp(-dt * this.lipMotion.kanaRelease), this.vowelForm] : null;
      }
      const target2 = this.lipMotion.openness === 1 ? m.open : Math.min(1, m.open * this.lipMotion.openness);
      const k2 = target2 > this.mouth ? 1 - Math.exp(-dt * 30) : 1 - Math.exp(-dt * this.lipMotion.kanaRelease);
      this.mouth += (target2 - this.mouth) * k2;
      if (m.form !== null) this.vowelForm = m.form;
      return [this.mouth, this.vowelForm];
    }
    const v = this.speaking ? this.voice : 0;
    const relax = 1 - Math.exp(-dt * this.lipMotion.relax);
    this.voicePeak = v > this.voicePeak ? v : this.voicePeak + (v - this.voicePeak) * relax;
    this.voiceTrough = v < this.voiceTrough ? v : this.voiceTrough + (v - this.voiceTrough) * relax;
    const peak = Math.max(this.voicePeak, 0.05);
    const hints = this.voiceHints;
    if (v < peak * this.lipMotion.arm) {
      this.syllableArmed = true;
      this.vowelVoteTime = 0;
      if (hints && v <= 0.075) resetVowelSwitch(hints);
    } else if (this.syllableArmed && v > peak * this.lipMotion.trigger && v > 0.1) {
      this.syllableArmed = false;
      const r = Math.random();
      this.vowel = r < 0.4 ? "a" : r < 0.58 ? "o" : r < 0.74 ? "e" : r < 0.88 ? "i" : "u";
      this.vowelVoteTime = 0.12;
      if (hints) {
        hints.votes = { a: 0, i: 0, u: 0, e: 0, o: 0 };
        resetVowelSwitch(hints);
      }
    }
    if (this.vowelVoteTime > 0) {
      this.vowelVoteTime = Math.max(0, this.vowelVoteTime - dt);
      if (hints) {
        if (hints.sample) hints.votes[hints.sample] += hints.confidence;
        const [[leader, votes], [, runnerUp]] = Object.entries(hints.votes).sort((a, b) => b[1] - a[1]);
        if (votes > 0 && (this.vowelVoteTime === 0 || votes >= 1.45 && votes - runnerUp >= 0.45)) {
          hints.locked = /** @type {VoiceVowel} */
          leader;
          this.vowelVoteTime = 0;
        }
      }
    } else if (hints && v > 0.075) {
      advanceVowelSwitch(hints, dt);
    }
    if (hints) hints.sample = null;
    const range = this.voicePeak - this.voiceTrough;
    const rise = range < peak * this.lipMotion.range ? 1 : Math.max(0, (v - this.voiceTrough) / range);
    const shape = VOWELS[hints?.locked ?? this.vowel ?? "a"];
    const level = Math.min(1, Math.pow(v, 0.7) * 1.15) * Math.pow(rise, this.lipMotion.risePower);
    const baseTarget = this.speaking ? Math.min(0.95, level) * (0.45 + 0.55 * shape.open / 0.9) : 0;
    const target = this.lipMotion.openness === 1 ? baseTarget : Math.min(1, baseTarget * this.lipMotion.openness);
    const k = target > this.mouth ? 1 - Math.exp(-dt * 40) : 1 - Math.exp(-dt * this.lipMotion.audioRelease);
    this.mouth += (target - this.mouth) * k;
    if (this.speaking) this.vowelForm = shape.form;
    return this.speaking || this.mouth > 0.01 ? [this.mouth, this.vowelForm] : null;
  }
  // Breathing: inhale ~40% of the cycle, a slower exhale, a short pause at the bottom,
  // and a period that drifts between ~3.2 and 4.6 s so it never looks metronomic.
  breathValue(dt) {
    this.breathPhase = (this.breathPhase ?? 0) + dt / (this.breathPeriod ?? 3.8);
    if (this.breathPhase >= 1) {
      this.breathPhase -= 1;
      this.breathPeriod = 3.2 + Math.random() * 1.4;
    }
    const x2 = this.breathPhase;
    if (x2 < 0.4) return sstep2(0, 0.4, x2);
    if (x2 < 0.88) return 1 - sstep2(0.4, 0.88, x2);
    return 0;
  }
  // pick one at random, never the one that just played
  playRandom(ids) {
    const pool = ids.filter((k) => k !== this.lastAuto);
    this.playMotion(pool[Math.floor(Math.random() * pool.length)]);
  }
  playMotion(id) {
    this.lastAuto = id;
    this.play = { id, t: 0 };
    this.onMotion?.(id);
  }
  blinkValue(dt) {
    const b = this.blink;
    b.t += dt;
    if (b.t < b.start) return 1;
    const x2 = (b.t - b.start) / 0.17;
    if (x2 >= 1) {
      if (b.double) {
        b.double = false;
        b.start = b.t + 0.07;
      } else {
        b.start = b.t + 1.8 + Math.random() * 4.2;
        b.double = Math.random() < 0.18;
      }
      return 1;
    }
    return x2 < 0.45 ? 1 - x2 / 0.45 : (x2 - 0.45) / 0.55;
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    const T = {};
    for (const p of PARAMS) T[p.id] = p.def;
    if (this.mode === "manual") {
      Object.assign(T, this.manual);
    } else if (this.mode === "auto") {
      T.angleX = fbm(t * 0.18, 1) * 10 + this.gaze.x * 11;
      T.angleY = fbm(t * 0.15, 2) * 6 - 1 + this.gaze.y * 7;
      T.angleZ = fbm(t * 0.12, 3) * 10;
      T.bodyAngleX = fbm(t * 0.1, 4) * 5 * (this.planted ? 0.35 : 1);
      T.bodyAngleZ = fbm(t * 0.09, 5) * 4 * (this.planted ? 0.35 : 1);
      T.weightShift = this.planted ? weightTransfer(t) : 0.7 * Math.sin(t * Math.PI * 2 / 5);
      T.armAngle = fbm(t * 0.14, 6) * 5;
      T.handAngle = fbm(t * 0.21, 7) * 5;
      if (t > this.gaze.next) {
        const r = Math.random();
        this.gaze.x = r < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.8;
        this.gaze.y = r < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.5;
        this.gaze.next = t + 0.8 + Math.random() * 2.5;
      }
      T.gazeX = this.gaze.x + T.angleX / 60;
      T.gazeY = this.gaze.y + T.angleY / 60;
      if (t > this.tap.next) {
        this.tap.until = t + 1.1;
        this.tap.next = t + 5 + Math.random() * 6;
      }
      if (this.speaking) {
        this.nextIdle = Math.max(this.nextIdle, t + 2.5);
        this.nextAuto = Math.max(this.nextAuto, t + 6);
        const g = this.talkGain;
        this.talkNod = (this.talkNod ?? 0) + (this.voice * 7 * g - (this.talkNod ?? 0)) * Math.min(1, dt * 6);
        T.angleY -= this.talkNod;
        T.angleX += fbm(t * 0.6, 11) * 5 * g;
        T.angleZ += fbm(t * 0.5, 12) * 4 * g;
      }
      if (!this.speaking && t > this.emotionUntil) {
        this.expr = "normal";
        this.emotionUntil = Infinity;
      }
      if (this.speaking) {
      } else if (!this.play && this.autoMotion && t > this.nextAuto) {
        this.playRandom(Object.keys(MOTIONS).filter((k2) => k2 !== "surprise"));
        this.nextAuto = t + 15 + Math.random() * 10;
        this.nextIdle = Math.max(this.nextIdle, t + 5);
      } else if (!this.play && this.autoIdle && t > this.nextIdle) {
        this.playRandom(Object.keys(IDLE_MOTIONS));
        this.nextIdle = t + 5 + Math.random() * 5;
      }
    } else if (this.mode === "mouse" && this.pointer) {
      const dx = (this.pointer[0] - this.faceCenter[0]) / 500, dy = (this.pointer[1] - this.faceCenter[1]) / 500;
      T.angleX = clamp3(dx * 30, -30, 30);
      T.angleY = clamp3(-dy * 30, -30, 30);
      T.angleZ = clamp3(-dx * dy * 25, -12, 12);
      T.bodyAngleX = clamp3(dx * 10, -10, 10) * 0.6;
      T.gazeX = clamp3(dx * 1.4, -1, 1);
      T.gazeY = clamp3(-dy * 1.4, -1, 1);
      T.handAngle = clamp3(dx * 4, -5, 5);
    }
    if (this.mode !== "manual") {
      T.breath = this.breathValue(dt);
      if (t < this.tap.until) T.fingerTap = Math.max(0, Math.sin((this.tap.until - t) * Math.PI * 3.6)) ** 2;
    }
    let M = null, mw = 0;
    if (this.play) {
      const def = ALL_MOTIONS[this.play.id];
      this.play.t += dt;
      if (this.play.t >= def.dur) {
        this.play = null;
        this.onMotion?.(null);
      } else {
        M = {};
        for (const [id, keys3] of Object.entries(def.tracks))
          M[id] = sampleTrack(keys3, this.play.t) * (def.idle && IDLE_SCALED.test(id) ? IDLE_GAIN.amp : 1);
        mw = sstep2(0, 0.15, this.play.t) * (1 - sstep2(def.dur - 0.25, def.dur, this.play.t));
        for (const [id, v] of Object.entries(M)) {
          if (ADDITIVE.has(id)) T[id] += v;
          else if (id === "breath") T[id] += (v - T[id]) * mw;
          else if (!FACE_TRACKS.has(id)) T[id] = Math.max(T[id], Math.max(0, v));
        }
      }
    }
    if (this.mode !== "manual") T.angleY += T.breath * 1.6;
    if (this.armRig?.arms && this.mode !== "manual") {
      const { arms, body, legs } = this.armRig;
      const tilt2 = -T.bodyAngleZ / 10 * body.maxRoll + (legs ? legs.tilt * (1 - (legs.spine ?? 0.7)) * T.weightShift : 0);
      const time = clamp3(dt, 0, 0.05), count2 = Math.ceil(time * 240);
      for (let i2 = 0; i2 < count2; i2++) {
        const h = time / count2;
        this.armVelocity += (100 * (-tilt2 * 0.65 - this.armFollow) - 18 * this.armVelocity) * h;
        this.armFollow += this.armVelocity * h;
      }
      const swing = (arms.swing ?? ARM_DEFAULTS.swing) * Math.PI / 180;
      const inward = arms.inward ?? ARM_DEFAULTS.inward;
      for (const [side, sign] of [["L", 1], ["R", -1]]) {
        const relative = sign * this.armFollow;
        const limit2 = swing * (relative < 0 ? inward : 1);
        T[`armSwing${side}`] = clamp3((limit2 > 0 ? relative / limit2 : 0) + (T.breath - 0.5) * 0.06, -1, 1);
        T[`elbowBend${side}`] = T.breath * 0.025;
      }
    }
    const E = EXPRESSIONS[this.expr].p;
    const keys2 = ["eyeOpen", "eyeOpenL", "eyeSmileL", "eyeSmile", "mouthOpen", "mouthForm", "blush", "browY", "browAngle", "gx", "gy"];
    const target = {
      eyeOpen: E.eyeOpen ?? 1,
      eyeOpenL: E.eyeOpenL ?? E.eyeOpen ?? 1,
      eyeSmileL: E.eyeSmileL ?? E.eyeSmile ?? 0,
      eyeSmile: E.eyeSmile ?? 0,
      mouthOpen: E.mouthOpen ?? 0,
      mouthForm: E.mouthForm ?? 0,
      blush: E.blush ?? 0,
      browY: E.browY ?? 0,
      browAngle: E.browAngle ?? 0,
      gx: E.glance?.[0] ?? 0,
      gy: E.glance?.[1] ?? 0
    };
    const k = 1 - Math.exp(-dt * 9);
    for (const key of keys2) {
      if (this.exprMix[key] === void 0) this.exprMix[key] = target[key];
      this.exprMix[key] += (target[key] - this.exprMix[key]) * k;
    }
    const X = this.exprMix;
    const out = {};
    for (const p of PARAMS) {
      const id = p.id;
      if (this.mode === "manual" && !M) {
        out[id] = T[id];
        this.cur[id] = T[id];
        this.vel[id] = 0;
        continue;
      }
      let [stiff, zeta] = SPRINGS[id] ?? [120, 0.95];
      if (M && /^angle|^body/.test(id)) {
        if (ALL_MOTIONS[this.play?.id ?? ""]?.idle) {
          stiff *= IDLE_GAIN.stiff;
          zeta = 0.8;
        } else if (/^angle/.test(id)) {
          stiff *= 4.5;
          zeta = 0.75;
        }
      }
      const damp = 2 * Math.sqrt(stiff) * zeta;
      this.vel[id] += (stiff * (T[id] - this.cur[id]) - damp * this.vel[id]) * dt;
      this.cur[id] += this.vel[id] * dt;
      out[id] = this.cur[id];
    }
    let blink = 1;
    if (this.mode !== "manual") {
      blink = this.blinkValue(dt);
      out.eyeROpen = X.eyeOpen * blink;
      out.eyeLOpen = X.eyeOpenL * blink;
      out.eyeSmile = X.eyeSmile;
      out.eyeSmileL = X.eyeSmileL;
      out.mouthOpen = X.mouthOpen;
      out.mouthForm = X.mouthForm;
      out.blush = X.blush;
      out.browY = X.browY + (out.angleY > 0 ? out.angleY / 60 : 0) - (1 - blink) * 0.18;
      out.browAngle = X.browAngle;
      out.gazeX = clamp3(out.gazeX + X.gx, -1, 1);
      out.gazeY = clamp3(out.gazeY + X.gy, -1, 1);
    } else {
      out.eyeSmileL = out.eyeSmile;
    }
    if (M) {
      const mix = (key, v) => {
        out[key] += (v - out[key]) * mw;
      };
      const clampEye = (v) => Math.min(1.3, Math.max(0, v));
      if ("eyeOpen" in M) {
        mix("eyeROpen", clampEye(M.eyeOpen) * blink);
        if (!("eyeOpenL" in M)) mix("eyeLOpen", clampEye(M.eyeOpen) * blink);
      }
      if ("eyeOpenL" in M) mix("eyeLOpen", clampEye(M.eyeOpenL) * blink);
      if ("eyeSmile" in M) {
        mix("eyeSmile", M.eyeSmile);
        if (!("eyeSmileL" in M)) mix("eyeSmileL", M.eyeSmile);
      }
      if ("eyeSmileL" in M) mix("eyeSmileL", M.eyeSmileL);
      for (const id of ["mouthOpen", "mouthForm", "blush", "browY", "browAngle"])
        if (id in M) mix(id, id === "mouthOpen" || id === "blush" ? Math.max(0, M[id]) : M[id]);
    }
    const sm = this.speechMouth(dt);
    if (sm) {
      this.lipOpen = sm[0];
      this.lipForm = sm[1];
    } else if (this.lipOpen !== null && !this.speaking && !this.kana) this.lipOpen = null;
    if (this.lipOpen !== null) {
      out.mouthOpen = Math.max(out.mouthOpen * 0.3, this.lipOpen);
      out.mouthForm = clamp3(this.lipForm, -1, 1);
    }
    this.P = out;
    return out;
  }
};

// packages/runtime/src/engine/expression-overlay.js
var OVERLAY_EXPRESSIONS = {
  neutral: "normal",
  smile: "smile",
  shy: "shy",
  surprise: "surprise",
  halfLidded: "jito",
  angry: "angryTalk",
  sad: "sadTalk",
  wink: "wink"
};
var POSE = { sad: { pitch: -6, gy: -0.45 } };
var clamp4 = (v, a, b) => Math.max(a, Math.min(b, v));
var NEUTRAL = Object.freeze({ eyeOpen: 1, eyeOpenL: 1, eyeSmile: 0, eyeSmileL: 0, blush: 0, browY: 0, browAngle: 0, mouthOpen: 0, mouthForm: 0, gx: 0, gy: 0, pitch: 0 });
function overlayTarget(name, settings = {}, customExpressions = []) {
  const custom = customExpressions instanceof Map ? customExpressions.get(name) : customExpressions.find((entry) => entry.name === name);
  if (custom && !Object.hasOwn(OVERLAY_EXPRESSIONS, name)) {
    const p = custom.parameters ?? {};
    return {
      eyeOpen: p.eyeOpen ?? 1,
      eyeOpenL: p.eyeOpenL ?? p.eyeOpen ?? 1,
      eyeSmile: p.eyeSmile ?? 0,
      eyeSmileL: p.eyeSmileL ?? p.eyeSmile ?? 0,
      blush: p.blush ?? 0,
      browY: p.browY ?? 0,
      browAngle: p.browAngle ?? 0,
      mouthOpen: p.mouthOpen ?? 0,
      mouthForm: p.mouthForm ?? 0,
      gx: p.gazeX ?? 0,
      gy: p.gazeY ?? 0,
      pitch: p.pitch ?? 0
    };
  }
  const E = EXPRESSIONS[OVERLAY_EXPRESSIONS[name]]?.p ?? {}, pose2 = POSE[name] ?? {};
  const mouthOpen = name === "neutral" ? void 0 : settings[name]?.mouthOpen;
  return {
    eyeOpen: E.eyeOpen ?? 1,
    eyeOpenL: E.eyeOpenL ?? E.eyeOpen ?? 1,
    eyeSmile: E.eyeSmile ?? 0,
    eyeSmileL: E.eyeSmileL ?? E.eyeSmile ?? 0,
    blush: E.blush ?? 0,
    browY: E.browY ?? 0,
    browAngle: E.browAngle ?? 0,
    mouthOpen: mouthOpen ?? E.mouthOpen ?? 0,
    mouthForm: E.mouthForm ?? 0,
    gx: E.glance?.[0] ?? 0,
    gy: pose2.gy ?? E.glance?.[1] ?? 0,
    pitch: pose2.pitch ?? 0
  };
}
function applyOverlay(P, m) {
  const out = { ...P };
  out.eyeROpen = (P.eyeROpen ?? 1) * m.eyeOpen;
  out.eyeLOpen = (P.eyeLOpen ?? 1) * m.eyeOpenL;
  out.eyeSmile = Math.max(P.eyeSmile ?? 0, m.eyeSmile);
  out.eyeSmileL = Math.max(P.eyeSmileL ?? P.eyeSmile ?? 0, m.eyeSmileL);
  out.blush = Math.max(P.blush ?? 0, m.blush);
  out.browY = clamp4((P.browY ?? 0) + m.browY, -1, 1);
  out.browAngle = clamp4((P.browAngle ?? 0) + m.browAngle, -1, 1);
  out.mouthOpen = Math.max(P.mouthOpen ?? 0, m.mouthOpen);
  if (m.mouthOpen > (P.mouthOpen ?? 0)) out.mouthForm = m.mouthForm;
  out.gazeX = clamp4((P.gazeX ?? 0) + m.gx, -1, 1);
  out.gazeY = clamp4((P.gazeY ?? 0) + m.gy, -1, 1);
  out.angleY = clamp4((P.angleY ?? 0) + m.pitch, -30, 30);
  return out;
}
var ExpressionOverlay = class {
  /** @type {string} */
  name = "neutral";
  mix = { ...NEUTRAL };
  /**
   * @param {Record<string, { mouthOpen?: number }>} [settings] parsed per-expression settings
   * @param {import('./custom-expressions').CustomExpression[]} [customExpressions]
   */
  constructor(settings = {}, customExpressions = []) {
    this.settings = settings;
    this.customExpressions = new Map(customExpressions.map((entry) => [entry.name, entry]));
  }
  /** @param {string} name */
  set(name) {
    this.name = Object.hasOwn(OVERLAY_EXPRESSIONS, name) || this.customExpressions.has(name) ? name : "neutral";
  }
  get activeCustom() {
    return this.customExpressions.get(this.name) ?? null;
  }
  /** True while an expression is shown or still fading out. */
  get active() {
    return this.name !== "neutral" || Object.keys(NEUTRAL).some((k) => Math.abs(this.mix[k] - NEUTRAL[k]) > 1e-3);
  }
  apply(P, dt) {
    if (!this.active) {
      this.mix = { ...NEUTRAL };
      return P;
    }
    const target = overlayTarget(this.name, this.settings, this.customExpressions), k = 1 - Math.exp(-Math.max(0, dt) * 12);
    for (const key of Object.keys(NEUTRAL)) this.mix[key] += (target[key] - this.mix[key]) * k;
    return applyOverlay(P, this.mix);
  }
};

// packages/runtime/src/engine/custom-expressions.ts
var CUSTOM_EXPRESSION_NAME_RE = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
var CUSTOM_EYE_SPRITE_RE = /^eyes_[A-Za-z0-9_-]{1,58}$/;
var CUSTOM_MOUTH_SPRITE_RE = /^mouth_[A-Za-z0-9_-]{1,58}$/;
var MAX_CUSTOM_EXPRESSIONS = 64;
var CUSTOM_EXPRESSION_PARAMETER_RANGES = {
  eyeOpen: [0, 1.3],
  eyeOpenL: [0, 1.3],
  eyeSmile: [0, 1],
  eyeSmileL: [0, 1],
  blush: [0, 1],
  browY: [-1, 1],
  browAngle: [-1, 1],
  mouthOpen: [0, 1],
  mouthForm: [-1, 1],
  gazeX: [-1, 1],
  gazeY: [-1, 1],
  pitch: [-30, 30]
};
function isCustomExpressionName(value) {
  return typeof value === "string" && CUSTOM_EXPRESSION_NAME_RE.test(value) && !Object.hasOwn(OVERLAY_EXPRESSIONS, value) && !Object.hasOwn(Object.prototype, value) && value !== "prototype";
}
function plainObject(input, path) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError(`${path}: expected an object`);
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) throw new TypeError(`${path}: expected a plain object`);
  return input;
}
function parseParameters(input, path) {
  const raw = plainObject(input, path);
  const result = {};
  for (const key of Object.keys(CUSTOM_EXPRESSION_PARAMETER_RANGES)) {
    if (!Object.hasOwn(raw, key)) continue;
    const value = raw[key], [min, max2] = CUSTOM_EXPRESSION_PARAMETER_RANGES[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max2) {
      throw new RangeError(`${path}.${key}: expected a number from ${min} to ${max2}`);
    }
    result[key] = value;
  }
  return result;
}
function parseCustomExpressions(input) {
  if (!Array.isArray(input) || input.length > MAX_CUSTOM_EXPRESSIONS) {
    throw new TypeError(`expected an array of up to ${MAX_CUSTOM_EXPRESSIONS} expressions`);
  }
  const names2 = /* @__PURE__ */ new Set();
  return Array.from(input, (entry, index) => {
    const path = `[${index}]`;
    const { name, label, eyes, blink, mouth, parameters, overlays } = plainObject(entry, path);
    if (!isCustomExpressionName(name)) throw new TypeError(`${path}.name: invalid or reserved expression ID`);
    if (names2.has(name)) throw new TypeError(`${path}.name: duplicate expression ID "${name}"`);
    names2.add(name);
    const result = { name };
    if (label !== void 0) {
      if (typeof label !== "string" || !label.trim() || label.trim().length > 64) {
        throw new TypeError(`${path}.label: expected 1\u201364 characters`);
      }
      result.label = label.trim();
    }
    if (eyes !== void 0) {
      if (typeof eyes !== "string" || !CUSTOM_EYE_SPRITE_RE.test(eyes)) throw new TypeError(`${path}.eyes: invalid eye sprite name`);
      result.eyes = eyes;
    }
    if (blink !== void 0) {
      if (typeof blink !== "boolean") throw new TypeError(`${path}.blink: expected a boolean`);
      result.blink = blink;
    }
    if (mouth !== void 0) {
      if (typeof mouth !== "string" || !CUSTOM_MOUTH_SPRITE_RE.test(mouth)) throw new TypeError(`${path}.mouth: invalid mouth sprite name`);
      result.mouth = mouth;
    }
    if (parameters !== void 0) result.parameters = parseParameters(parameters, `${path}.parameters`);
    if (overlays !== void 0) {
      if (!Array.isArray(overlays) || overlays.length > 16) {
        throw new TypeError(`${path}.overlays: expected an array of up to 16 overlay names`);
      }
      const names3 = Array.from(overlays, (value) => {
        if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
          throw new TypeError(`${path}.overlays: invalid overlay name`);
        }
        return value;
      });
      if (new Set(names3).size !== names3.length) throw new TypeError(`${path}.overlays: duplicate overlay name`);
      result.overlays = names3;
    }
    return result;
  });
}

// packages/runtime/src/engine/expression-settings.ts
var isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
function parseExpressionSettings(input) {
  if (!isObject(input)) throw new TypeError("expressions: expected an object");
  const settings = {};
  for (const [name, entry] of Object.entries(input)) {
    if (name === "neutral" || !Object.hasOwn(OVERLAY_EXPRESSIONS, name)) continue;
    if (!isObject(entry)) throw new TypeError(`expressions.${name}: expected an object`);
    const parsed = {}, value = entry.mouthOpen;
    if (value !== void 0) {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1)
        throw new RangeError(`expressions.${name}.mouthOpen: expected 0\u20131`);
      parsed.mouthOpen = value;
    }
    settings[name] = parsed;
  }
  return settings;
}

// packages/runtime/src/engine/createMeshAvatar.js
var EYE_PARTS = ["ball", "low", "crease", "lash"];
var imageCache = /* @__PURE__ */ new Map();
var jsonCache = /* @__PURE__ */ new Map();
async function loadJson(src) {
  if (!jsonCache.has(src)) jsonCache.set(src, fetch(src).then((r) => {
    if (!r.ok) throw new Error(`failed to load ${src}`);
    return r.json();
  }));
  return jsonCache.get(src);
}
function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const result = new Promise((res, rej) => {
    const i2 = new Image();
    i2.onload = () => res(i2);
    i2.onerror = () => rej(new Error(`failed to load ${src}`));
    i2.src = src;
  });
  imageCache.set(src, result);
  return result;
}
function channelOf(img, ch) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const a = new Uint8Array(c.width * c.height);
  for (let i2 = 0; i2 < a.length; i2++) a[i2] = d[i2 * 4 + ch];
  return a;
}
var alphaOf = (img) => channelOf(img, 3);
function cropImage(img, [x2, y, w, h]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").drawImage(img, x2, y, w, h, 0, 0, w, h);
  return c;
}
function deformTassel(ch, mesh) {
  const [px, py] = ch.t.pivot, d = ch.dir, P = ch.pts;
  const sstep3 = (a, b, x2) => {
    const t = Math.min(1, Math.max(0, (x2 - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const c1 = Math.cos(ch.phi[0]), s1 = Math.sin(ch.phi[0]);
  const c2 = Math.cos(ch.phi[1]), s2 = Math.sin(ch.phi[1]);
  const r = mesh.rest, o = mesh.pos;
  for (let i2 = 0; i2 < r.length; i2 += 2) {
    const vx = r[i2] - px, vy = r[i2 + 1] - py;
    const along = vx * d[0] + vy * d[1];
    const ax = P[0][0] + vx * c1 - vy * s1, ay = P[0][1] + vx * s1 + vy * c1;
    const ux = vx - d[0] * ch.L1, uy = vy - d[1] * ch.L1;
    const bx = P[1][0] + ux * c2 - uy * s2, by = P[1][1] + ux * s2 + uy * c2;
    const w = sstep3(ch.L1 * 0.55, ch.L1 * 1.35, along);
    o[i2] = ax + (bx - ax) * w;
    o[i2 + 1] = ay + (by - ay) * w;
  }
}
async function createMeshAvatarImpl(canvas, options) {
  if (!options.assets && options.assetsBase === void 0) {
    throw new Error("createMeshAvatar requires assets or assetsBase.");
  }
  const customExpressions = options.customExpressions === void 0 ? [] : parseCustomExpressions(options.customExpressions);
  const rig = options.rig;
  const engine = createRig(rig);
  const {
    IMG,
    EYES,
    baseWeights,
    deformBase,
    eyePartY,
    eyePartAlpha,
    handWeights,
    handFrame,
    deformHand,
    TASSELS
  } = engine;
  const { Renderer, buildGrid } = createRenderer(engine, rig);
  const { Physics } = createPhysics(engine, rig);
  const { Cloth } = createCloth(engine, rig);
  const CLOTH = rig.cloth ?? [];
  const { createSprites } = createSpriteModule(engine, rig);
  const base2 = (options.assetsBase ?? "").replace(/\/?$/, "/");
  const asset = (name, build) => {
    if (options.assets) {
      if (!options.assets[name]) throw new Error(`Missing project asset: ${name}`);
      return options.assets[name];
    }
    return `${base2}${name}${build === void 0 ? "" : `?b=${build}`}`;
  };
  const meta = await loadJson(asset("layers.json"));
  const baseName = CLOTH.length ? "base_cloth" : "base";
  const names2 = [baseName, ...rig.hand ? ["hand"] : [], ...TASSELS.map((t) => t.name), ...CLOTH.map((c) => `cloth_${c.name}`), ...[0, 1].flatMap((i2) => EYE_PARTS.map((p) => `eye${i2}_${p}`)), "hairmask"];
  const imgs = Object.fromEntries(await Promise.all(names2.map(async (n) => [n, await loadImage(asset(`${n}.png`, meta.build))])));
  if (CLOTH.length) imgs.base = imgs.base_cloth;
  const hairMask = channelOf(imgs.hairmask, 0);
  const hairAt = (x2, y) => hairMask[Math.min(IMG.h - 1, Math.max(0, Math.round(y))) * IMG.w + Math.min(IMG.w - 1, Math.max(0, Math.round(x2)))] / 255;
  const R = new Renderer(canvas, { padTop: options.padTop ?? rig.view.padTop, padSide: options.padSide ?? rig.view.padSide, fit: options.fit, viewport: options.viewport });
  const rects = { base: [0, 0, IMG.w, IMG.h], ...meta.layers };
  const cloth = new Cloth();
  const addCloth = (c) => {
    const n = `cloth_${c.name}`;
    const mesh = buildGrid(rects[n], rig.mesh.clothCell ?? 8, alphaOf(imgs[n]), imgs[n].width);
    cloth.attach(c.name, mesh);
    R.addLayer(n, imgs[n], mesh);
  };
  CLOTH.filter((c) => c.behind).forEach(addCloth);
  const baseMesh = buildGrid(rects.base, rig.mesh.baseCell, alphaOf(imgs.base), imgs.base.width, rig.mesh.fine);
  const baseW = [];
  for (let i2 = 0; i2 < baseMesh.rest.length / 2; i2++) {
    const x2 = baseMesh.rest[i2 * 2], y = baseMesh.rest[i2 * 2 + 1];
    baseW.push(baseWeights(x2, y, hairAt(x2, y)));
  }
  R.addLayer("base", imgs.base, baseMesh, { face: true });
  const eyeParts = [];
  EYES.forEach((e, i2) => {
    for (const part of EYE_PARTS) {
      const n = `eye${i2}_${part}`;
      const pill = rects["eye" + i2 + "_ball"][2] === 64 && rects["eye" + i2 + "_ball"][3] === 129 && rig.image.width === 1254;
      if (pill && part !== "ball") continue;
      const mesh = buildGrid(rects[n], part === "ball" ? rig.mesh.eyeBallCell : rig.mesh.eyeCell, pill ? new Uint8Array(64 * 129).fill(255) : alphaOf(imgs[n]), imgs[n].width);
      const W = [];
      for (let k = 0; k < mesh.rest.length / 2; k++) W.push(baseWeights(mesh.rest[k * 2], mesh.rest[k * 2 + 1], 0));
      const layer = R.addLayer(n, imgs[n], mesh, { eyeBall: part === "ball" ? i2 : void 0 });
      eyeParts.push({ e, eye: i2, part, mesh, W, layer });
    }
  });
  let sprites = null;
  try {
    {
      const sheet = await loadJson(asset("sprites/sprites.json"));
      const simgs = Object.fromEntries(await Promise.all(Object.keys(sheet.layers).map(async (n) => [n, await loadImage(asset(`sprites/${n}.png`, sheet.build))])));
      sprites = createSprites(R, sheet, simgs, buildGrid, alphaOf);
    }
  } catch (err2) {
    console.warn("eye / mouth sprites not loaded:", err2);
  }
  CLOTH.filter((c) => !c.behind).forEach(addCloth);
  let overlays = null;
  try {
    const sheet = await loadJson(asset("overlays/overlays.json"));
    const images = Object.fromEntries(await Promise.all(sheet.overlays.map(async (item) => [item.name, await loadImage(asset(`overlays/${item.file}`))])));
    overlays = createOverlayLayers(R, sheet, images, buildGrid, alphaOf, baseWeights, rig.mesh.spriteCell, IMG.w, IMG.h, cropImage);
  } catch (err2) {
    if (options.assets?.["overlays/overlays.json"]) console.warn("overlay layers not loaded:", err2);
  }
  const tassels = TASSELS.map((t) => {
    const mesh = buildGrid(rects[t.name], rig.mesh.tasselCell, alphaOf(imgs[t.name]), imgs[t.name].width);
    return R.addLayer(t.name, imgs[t.name], mesh);
  });
  const handMesh = rig.hand ? buildGrid(rects.hand, rig.mesh.handCell, alphaOf(imgs.hand), imgs.hand.width) : { rest: [], pos: [] };
  const handW = [];
  for (let i2 = 0; i2 < handMesh.rest.length / 2; i2++) handW.push(handWeights(handMesh.rest[i2 * 2], handMesh.rest[i2 * 2 + 1]));
  if (rig.hand) R.addLayer("hand", imgs.hand, handMesh);
  const physics = new Physics();
  const motion = new Motion(rig.view.gazeCenter ?? [rig.head.cx, rig.head.cy], !!rig.legs, rig.arms ? rig : null);
  if (options.lipSync !== void 0) motion.setLipSync(options.lipSync);
  const listeners = /* @__PURE__ */ new Set();
  motion.onMotion = (id) => {
    for (const fn of listeners) fn(id);
  };
  let parameters = {}, parameterWeight = 1, parameterWeights = {}, lastParameters = {};
  const expression = new ExpressionOverlay(
    options.expressions === void 0 ? void 0 : parseExpressionSettings(options.expressions),
    customExpressions
  );
  const expressions = Object.freeze([
    ...Object.entries(OVERLAY_EXPRESSIONS).map(([id, motion2]) => ({
      id,
      label: EXPRESSIONS[motion2].label.replace(/^[a-z]/, (letter) => letter.toUpperCase()),
      custom: false
    })),
    ...customExpressions.map(({ name, label }) => ({ id: name, label: label ?? name, custom: true }))
  ]);
  let userOverlays = [];
  const syncOverlays = () => overlays?.set([.../* @__PURE__ */ new Set([...userOverlays, ...expression.activeCustom?.overlays ?? []])]);
  let expressionParameters = true;
  const tmp = [0, 0];
  function updateParameters(dt) {
    const P = { ...motion.update(dt) };
    for (const [key, value] of Object.entries(parameters)) {
      const weight = parameterWeight * (parameterWeights[key] ?? 1);
      P[key] = weight === 1 ? value : (P[key] ?? 0) + (value - (P[key] ?? 0)) * weight;
    }
    if (motion.lipOpen !== null) {
      P.mouthOpen = motion.P.mouthOpen;
      if (!options.preserveMouthForm || parameters.mouthForm === void 0 || motion.speaking && motion.voiceHints?.locked) {
        P.mouthForm = motion.P.mouthForm;
      }
    }
    const expressed = expression.apply(P, dt);
    const out = expressionParameters ? expressed : P;
    if (expressionParameters && expression.activeCustom && motion.lipOpen !== null) {
      out.mouthOpen = P.mouthOpen;
      out.mouthForm = P.mouthForm;
    }
    lastParameters = out;
    return out;
  }
  function tick(dt) {
    const P = updateParameters(dt);
    const phys = physics.step(P, dt);
    const bp = baseMesh.pos, br = baseMesh.rest;
    for (let i2 = 0; i2 < baseW.length; i2++) {
      deformBase(br[i2 * 2], br[i2 * 2 + 1], baseW[i2], P, phys, tmp);
      bp[i2 * 2] = tmp[0];
      bp[i2 * 2 + 1] = tmp[1];
    }
    const eyeOpenFor = (v, eye) => sprites?.eyesDrawn[eye] ? 1 : v;
    for (const ep of eyeParts) {
      const open = eyeOpenFor(ep.eye === 0 ? P.eyeROpen : P.eyeLOpen, ep.eye);
      const smile = ep.eye === 0 ? P.eyeSmile : P.eyeSmileL ?? P.eyeSmile;
      ep.layer.alpha = eyePartAlpha(ep.part, open, smile);
      const r = ep.mesh.rest, o = ep.mesh.pos;
      for (let k = 0; k < ep.W.length; k++) {
        const x2 = r[k * 2], y = r[k * 2 + 1];
        deformBase(x2, eyePartY(ep.e, ep.part, x2, y, open, smile), ep.W[k], P, phys, tmp);
        o[k * 2] = tmp[0];
        o[k * 2 + 1] = tmp[1];
      }
    }
    const cover = sprites?.update(P, phys, dt, expressionSpriteSpec(expression.activeCustom, expression.name, motion.mode === "manual" ? null : motion.expr));
    if (cover) {
      for (const ep of eyeParts) if (cover.eyes[ep.eye]) ep.layer.alpha = 0;
    }
    overlays?.update(P, phys, deformBase, tmp);
    const hp = handMesh.pos, hr = handMesh.rest, HF = handFrame(P);
    for (let i2 = 0; i2 < handW.length; i2++) {
      deformHand(hr[i2 * 2], hr[i2 * 2 + 1], handW[i2], P, HF, tmp);
      hp[i2 * 2] = tmp[0];
      hp[i2 * 2 + 1] = tmp[1];
    }
    physics.chains.forEach((ch, k) => deformTassel(ch, tassels[k].mesh));
    if (CLOTH.length) {
      cloth.step(P, dt, phys);
      cloth.deform();
    }
    const ball = rig.view.irisTravel ?? 7;
    R.draw({
      angleX: P.angleX,
      angleY: P.angleY,
      angleZ: P.angleZ,
      eyes: [
        eyeOpenFor(P.eyeROpen, 0),
        P.eyeSmile,
        P.gazeX * ball,
        -P.gazeY * ball * 0.6,
        eyeOpenFor(P.eyeLOpen, 1),
        P.eyeSmileL ?? P.eyeSmile,
        P.gazeX * ball * 0.85,
        -P.gazeY * ball * 0.6
      ],
      // with sprites the drawn mouths replace the shader-painted one
      mouthOpen: cover?.mouthDrawn ? 0 : P.mouthOpen,
      mouthForm: P.mouthForm,
      cheek: P.blush,
      showMesh: false,
      originalAlpha: 0,
      joints: []
    });
  }
  let raf = 0, last2 = performance.now(), destroyed = false;
  const frame2 = (now) => {
    const dt = Math.min(0.05, (now - last2) / 1e3);
    last2 = now;
    tick(dt);
    raf = requestAnimationFrame(frame2);
  };
  if (!options.manual) raf = requestAnimationFrame(frame2);
  const motionList = [
    ...Object.entries(MOTIONS).map(([id, m]) => ({ id, label: m.label, idle: false })),
    ...Object.entries(IDLE_MOTIONS).map(([id, m]) => ({ id, label: m.label, idle: true }))
  ];
  return {
    motions: motionList,
    expressions,
    setParameters(values, weight = 1, weights = {}) {
      parameters = { ...values };
      parameterWeight = Math.min(1, Math.max(0, Number(weight) || 0));
      parameterWeights = Object.fromEntries(Object.entries(weights ?? {}).map(([key, value]) => [key, Math.min(1, Math.max(0, Number(value) || 0))]));
    },
    getParameters() {
      return { ...lastParameters };
    },
    /** 0..1 loudness of the voice being played (e.g. normalised RMS). */
    setVoiceLevel(v) {
      motion.setVoiceLevel(v);
    },
    setVoiceVowel(vowel, confidence) {
      motion.setVoiceVowel(vowel, confidence);
    },
    getVoiceVowel() {
      return motion.getVoiceVowel();
    },
    /** Partial mouth-movement settings; omitted fields retain their current values. */
    setLipSync(settings) {
      motion.setLipSync(settings);
    },
    /** true while TTS audio is playing: idle motions pause and the head nods along. */
    setSpeaking(on) {
      motion.setSpeaking(on);
    },
    /** AITuber OnAir emotion tag: happy / sad / angry / surprised / relaxed / neutral (or null). */
    setEmotion(tag, opts) {
      motion.setEmotion(tag, opts);
    },
    /** Live expression layered over tracking (see OVERLAY_EXPRESSIONS); 'neutral' clears it. */
    // parameters:false selects drawn expression sprites without changing numeric parameters.
    setExpression(name, { parameters: parameters2 = true } = {}) {
      expression.set(name);
      expressionParameters = parameters2;
      if (customExpressions.length) syncOverlays();
    },
    /** Show the named overlay layers (built/overlays/overlays.json) and hide the others. */
    setOverlays(names3) {
      if (!customExpressions.length) {
        overlays?.set(names3);
        return;
      }
      userOverlays = [...names3];
      syncOverlays();
    },
    /**
     * @overload
     * @param {{ includeCustom: true }} options
     * @returns {{ name: string, active: boolean }}
     */
    /**
     * @overload
     * @returns {{ name: keyof typeof OVERLAY_EXPRESSIONS, active: boolean }}
     */
    /** @param {{ includeCustom?: boolean }} [options] */
    getExpression({ includeCustom = false } = {}) {
      return { name: includeCustom || !expression.activeCustom ? expression.name : "neutral", active: expression.active };
    },
    /** How much the head moves with the voice while speaking (1 = default, calmer below). */
    setTalkGain(g) {
      motion.talkGain = Math.max(0, Number(g) || 0);
    },
    /** Play a motion or idle motion by id (see `motions`). */
    play(id) {
      if (motion.hasMotion(id)) motion.playMotion(id);
    },
    /** Move the mouth through the vowels of kana text (no audio; for previews). */
    speakKana(text, options2) {
      motion.speakKana(String(text ?? ""), options2);
    },
    holdMouth(vowel) {
      motion.holdMouth(vowel);
    },
    stopLipSync() {
      motion.stopLipSync();
    },
    getLipSyncState() {
      return motion.getLipSyncState();
    },
    setAutoIdle(on) {
      motion.autoIdle = !!on;
    },
    setLighting(value) {
      R.setLighting(value);
    },
    /** Show { scale, x, y } of the source image from the next frame; null restores the configured fit and padding. */
    setViewport(viewport) {
      R.setViewport(viewport);
    },
    getLightingStats() {
      return { ...R.lightingStats };
    },
    setAutoMotion(on) {
      motion.autoMotion = !!on;
    },
    /** Hair / tassel sway multiplier (1 = default). */
    setSwayGain(g) {
      physics.gain = g;
      cloth.gain = g;
    },
    setClothTuning(name, tuning) {
      cloth.setTuning(name, tuning);
    },
    /** Called with the motion id when a motion starts and with null when it ends. */
    onMotion(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Advance the simulation by `sec` and draw (for tests / hidden tabs). */
    advance(sec, fps2 = 60) {
      if (destroyed) return;
      if (sec === 0) tick(0);
      else for (let i2 = 0; i2 < Math.round(sec * fps2); i2++) tick(1 / fps2);
    },
    /** Update motion and lip sync without drawing a hidden preview. */
    advanceParameters(sec) {
      if (!destroyed) updateParameters(sec);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      listeners.clear();
      R.destroy();
    }
  };
}

// packages/runtime/src/engine/index.ts
var LIVE_EXPRESSIONS = Object.keys(OVERLAY_EXPRESSIONS);
async function createMeshAvatar(canvas, options) {
  return createMeshAvatarImpl(canvas, { ...options, rig: parseRig(options.rig) });
}

// packages/runtime/src/engine/vowel-detector.ts
var clamp5 = (x2, min = 0, max2 = 1) => Math.min(max2, Math.max(min, x2));
var WINDOW = 512;
var ORDER = 10;
var FIRST_BIN = 125;
var BIN_HZ = 25;
var BINS = 135;
var noVowel = (level) => ({ level, vowel: null, confidence: 0 });
function audioLevel(samples, gain = 1) {
  if (!samples.length) return 0;
  let sum = 0;
  for (const value of samples) sum += value * value;
  const level = (Math.sqrt(sum / samples.length) - 8e-3) * clamp5(Number.isFinite(gain) ? gain : 0, 0, 10) * 5;
  return Number.isFinite(level) ? clamp5(level) : 0;
}
function createVowelDetector({ gain = 1 } = {}) {
  const signal = new Float64Array(WINDOW);
  const hann = new Float64Array(WINDOW), raw = new Float64Array(WINDOW), emphasized = new Float64Array(WINDOW);
  const autocorrelation = new Float64Array(ORDER + 1), lpc = new Float64Array(ORDER + 1);
  const real = new Float64Array(BINS * ORDER), imaginary = new Float64Array(BINS * ORDER);
  const goertzel = new Float64Array(BINS), envelope = new Float64Array(BINS);
  const power = new Float64Array(BINS + 1);
  let fir = new Float64Array(0), stride = 1, rate = 0, inputRate = 0, windowLength = 0;
  let speakerScale = 0, periodicity = 0, clearPitch = false;
  function prepare(sampleRate) {
    inputRate = sampleRate;
    stride = Math.max(1, Math.min(Math.round(sampleRate / 8e3), Math.floor(sampleRate / 7200)));
    rate = sampleRate / stride;
    const half = 6 * stride;
    fir = new Float64Array(2 * half + 1);
    const cutoff = 0.43 / stride;
    let weight = 0;
    for (let offset = -half; offset <= half; offset++) {
      const sinc = offset === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * offset) / (Math.PI * offset);
      const tap = sinc * (0.5 + 0.5 * Math.cos(Math.PI * offset / half));
      fir[offset + half] = tap;
      weight += tap;
    }
    for (let i2 = 0; i2 < fir.length; i2++) fir[i2] /= weight;
    for (let bin = 0; bin < BINS; bin++) {
      const angle = 2 * Math.PI * (FIRST_BIN + bin * BIN_HZ) / rate;
      goertzel[bin] = 2 * Math.cos(angle);
      for (let i2 = 0; i2 < ORDER; i2++) {
        real[bin * ORDER + i2] = Math.cos(angle * (i2 + 1));
        imaginary[bin * ORDER + i2] = Math.sin(angle * (i2 + 1));
      }
    }
  }
  function decimate(samples) {
    const length = Math.min(WINDOW, Math.floor((samples.length - fir.length) / stride) + 1);
    if (length < 105) return 0;
    let mean = 0;
    const start = samples.length - fir.length - (length - 1) * stride;
    for (let i2 = 0; i2 < length; i2++) {
      let value = 0;
      const offset = start + i2 * stride;
      for (let tap = 0; tap < fir.length; tap++) value += samples[offset + tap] * fir[tap];
      signal[i2] = value;
      mean += value;
    }
    mean /= length;
    for (let i2 = 0; i2 < length; i2++) signal[i2] -= mean;
    return length;
  }
  function estimatePitch(samples, length) {
    const minLag = Math.max(2, Math.floor(rate / 425));
    const maxLag = Math.min(Math.floor(rate / 55), Math.floor(length * 0.52));
    let previous = 0, previousPrevious = 0, strongest = 0, lagAtPeak = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0, left = 0, right = 0;
      for (let i2 = lag; i2 < length; i2++) {
        const x2 = samples[i2], y = samples[i2 - lag];
        sum += x2 * y;
        left += x2 * x2;
        right += y * y;
      }
      const correlation = sum / (Math.sqrt(left * right) || 1);
      if (previous > previousPrevious && previous >= correlation && previous > strongest) {
        strongest = previous;
        const fraction = 0.5 * (previousPrevious - correlation) / (previousPrevious - 2 * previous + correlation);
        lagAtPeak = lag - 1 + fraction;
        if (strongest >= 0.84) break;
      }
      previousPrevious = previous;
      previous = correlation;
    }
    periodicity = strongest;
    return lagAtPeak;
  }
  function voicedPitch(length) {
    const lag = estimatePitch(signal, length);
    if (periodicity >= 0.48) return rate / lag;
    let lower = signal[0];
    const mix = 1 - Math.exp(-2 * Math.PI * 680 / rate);
    for (let i2 = 0; i2 < length; i2++) {
      lower += mix * (signal[i2] - lower);
      raw[i2] = lower;
    }
    const lowLag = estimatePitch(raw, length);
    if (periodicity < 0.66) return 0;
    return correlationAt(lowLag, length) >= 0.32 ? rate / lowLag : 0;
  }
  function correlationAt(lag, length) {
    let cross = 0, left = 0, right = 0;
    const offset = Math.ceil(lag), fraction = offset - lag;
    for (let i2 = offset; i2 < length; i2++) {
      const a = signal[i2 - offset], b = signal[i2 - offset + 1];
      const x2 = signal[i2], y = a + (b - a) * fraction;
      cross += x2 * y;
      left += x2 * x2;
      right += y * y;
    }
    return cross / (Math.sqrt(left * right) || 1);
  }
  function estimateEnvelope(length) {
    if (windowLength !== length) {
      windowLength = length;
      for (let i2 = 0; i2 < length; i2++) hann[i2] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i2 / (length - 1));
    }
    let prior = signal[0];
    for (let i2 = 0; i2 < length; i2++) {
      const value = signal[i2];
      raw[i2] = value * hann[i2];
      emphasized[i2] = (value - 0.7 * prior) * hann[i2];
      prior = value;
    }
    for (let lag = 0; lag <= ORDER; lag++) {
      let sum = 0;
      for (let i2 = lag; i2 < length; i2++) sum += emphasized[i2] * emphasized[i2 - lag];
      autocorrelation[lag] = sum;
    }
    lpc.fill(0);
    let residual = autocorrelation[0] * 1.0001;
    if (residual < 1e-9) return false;
    for (let order = 1; order <= ORDER; order++) {
      let cross = autocorrelation[order];
      for (let i2 = 1; i2 < order; i2++) cross += lpc[i2] * autocorrelation[order - i2];
      const reflection = clamp5(-cross / residual, -0.999, 0.999);
      for (let i2 = 1; i2 * 2 <= order; i2++) {
        const j = order - i2, left = lpc[i2], right = lpc[j];
        lpc[i2] = left + reflection * right;
        lpc[j] = right + reflection * left;
      }
      lpc[order] = reflection;
      residual *= 1 - reflection * reflection;
      if (order === 2 && residual < 1e-3 * autocorrelation[0]) return false;
    }
    for (let bin = 0; bin < BINS; bin++) {
      let x2 = 1, y = 0;
      for (let i2 = 0; i2 < ORDER; i2++) {
        x2 += lpc[i2 + 1] * real[bin * ORDER + i2];
        y += lpc[i2 + 1] * imaginary[bin * ORDER + i2];
      }
      envelope[bin] = -Math.log(x2 * x2 + y * y + 1e-12);
    }
    return true;
  }
  function windowPower(multiplier, length) {
    let previous = 0, earlier = 0;
    for (let i2 = 0; i2 < length; i2++) {
      const value = raw[i2] + multiplier * previous - earlier;
      earlier = previous;
      previous = value;
    }
    return Math.max(0, previous * previous + earlier * earlier - multiplier * previous * earlier);
  }
  function hasVoicedHarmonics(pitch2, length) {
    const lag = rate / pitch2;
    const repeat = correlationAt(lag, length);
    const repeatTwice = correlationAt(2 * lag, length);
    const angle = 2 * Math.PI * pitch2 / rate;
    let onTotal = 0, offTotal = 0, strongest = 0, runnerUp = 0;
    let below = windowPower(2 * Math.cos(angle * 0.5), length);
    for (let multiple = 1; multiple * pitch2 < 2900; multiple++) {
      const on = windowPower(2 * Math.cos(angle * multiple), length);
      const above = windowPower(2 * Math.cos(angle * (multiple + 0.5)), length);
      onTotal += on;
      offTotal += 0.5 * (below + above);
      const supported = on - Math.max(below, above);
      if (supported > strongest) {
        runnerUp = strongest;
        strongest = supported;
      } else runnerUp = Math.max(runnerUp, supported);
      below = above;
    }
    const repeats = repeat >= 0.65 ? repeat >= 0.82 || repeatTwice >= 0.33 : repeat >= 0.52 && repeatTwice >= 0.75;
    clearPitch = onTotal > 2.55 * offTotal && repeats;
    return repeat >= 0.44 && onTotal > 1.35 * offTotal && runnerUp > 4e-3 * strongest;
  }
  function measureBands(length) {
    for (let bin = 0; bin < BINS; bin++) {
      power[bin + 1] = power[bin] + windowPower(goertzel[bin], length);
    }
  }
  function density(lo, hi) {
    const start = Math.max(0, Math.ceil((lo * speakerScale - FIRST_BIN) / BIN_HZ));
    const end = Math.min(BINS, Math.ceil((hi * speakerScale - FIRST_BIN) / BIN_HZ));
    return 10 * Math.log10(Math.max(0, power[end] - power[start]) / Math.max(1, end - start) + 1e-15);
  }
  function resonancePower(lo, hi) {
    let peak = -Infinity;
    for (let hz = lo + 60; hz <= hi - 60; hz += 30) peak = Math.max(peak, density(hz - 60, hz + 60));
    return peak;
  }
  function classify(level) {
    let first = 0, secondLow = 0, hasFrontPeak = false;
    for (let bin = 1; bin < BINS - 1; bin++) {
      const left = envelope[bin - 1], center2 = envelope[bin], right = envelope[bin + 1];
      if (center2 <= left || center2 < right) continue;
      const fraction = 0.5 * (left - right) / (left - 2 * center2 + right);
      const hz = (FIRST_BIN + (bin + fraction) * BIN_HZ) / speakerScale;
      if (!first && hz >= 155 && hz <= 1080) first = hz;
      else if (!secondLow && hz >= Math.max(680, first + 180) && hz <= 1810) secondLow = hz;
      if (hz >= 1700 && hz <= 3300) hasFrontPeak = true;
    }
    const low = density(0, 430);
    const shoulder = density(430, 700) - low;
    const lowMid = density(700, 1050) - low;
    const middle = density(1050, 1550) - low;
    const upper = density(1550, 2150) - low;
    const high = density(2150, 3300) - low;
    const front = resonancePower(1850, 3130) - low;
    const back = resonancePower(730, 1550) - low;
    const frontRise = front - (density(1480, 1800) - low);
    const backLead = back - front;
    const openPair = first >= 650 && first <= 1050 && secondLow > 1130 && secondLow < 1665 && lowMid > -12;
    const roundedPair = first >= 390 && first < 630 && secondLow >= 690 && secondLow <= 1140 && backLead > 7;
    const midPair = first >= 180 && first < 445 && secondLow >= 1050 && (secondLow < 1670 && middle > lowMid - 1 || secondLow >= 1600 && upper > lowMid + 3 && upper > high + 3);
    const frontPair = hasFrontPeak && first <= 620 && frontRise > 8 && backLead < 0;
    if (!clearPitch && !openPair && !roundedPair && !midPair && !frontPair) return noVowel(level);
    if (first >= 645 && lowMid > -15 && (secondLow > 1075 || lowMid > 2 || backLead > 8 && lowMid > shoulder + 3) || lowMid > -12 && backLead > 13 && lowMid > shoulder + 1.5 && (first >= 540 || secondLow > 680 && secondLow < 885 || !first)) {
      return { level, vowel: "a", confidence: 0.85 };
    }
    const centralPeak = secondLow >= 1050 && secondLow < 1665 && (middle > Math.max(shoulder - 4, upper + 2) && backLead > -1 || middle > lowMid - 3 && backLead > 2 && frontRise < 7);
    const raisedMid = secondLow >= 1590 && first <= 407 && lowMid < -20 && upper > lowMid + 2 && upper > high + 2 && frontRise < 7;
    const hasMidFormant = centralPeak || raisedMid;
    if (hasMidFormant && first > 0 && first < 445) return { level, vowel: "u", confidence: 0.82 };
    const risingFront = frontRise >= 5.2 && (front > -28.4 || frontRise > 7.5);
    const closeFront = front > -26.5 && frontRise >= 2.8 && backLead < 2.4 && first > 0 && first <= 300;
    if (hasFrontPeak && (risingFront || closeFront) && backLead < 5 && (first > 0 && first <= 333 && (shoulder < -8.5 || backLead < -13 && frontRise > 16) || first <= 385 && backLead < -15 && frontRise > 13 && lowMid < -11)) {
      return { level, vowel: "i", confidence: closeFront && !risingFront ? 0.68 : 0.84 };
    }
    if (first >= 350 && first < 650 && secondLow > 0 && secondLow < 1150 && backLead > 4.7 && (shoulder > -10 || lowMid - middle > 5)) return { level, vowel: "o", confidence: 0.82 };
    const darkMid = first >= 315 && first <= 395 && lowMid < -22 && shoulder < -9 && front < -20 && frontRise < 9.5 && backLead > -7.5;
    if (darkMid) return { level, vowel: "u", confidence: 0.74 };
    if (hasFrontPeak && first >= 325 && first < 640 && shoulder > -13 && lowMid < shoulder - 3 && backLead < 10.5 && (frontRise > 5 || shoulder - lowMid > 11 && front > -24 || backLead < -1 && front > -10)) {
      return { level, vowel: "e", confidence: 0.78 };
    }
    const roundedLow = first >= 340 && (!secondLow || secondLow < 1060 || shoulder > -6) || !first && shoulder > -15 || secondLow > 0 && secondLow < 845 || shoulder > -12 && lowMid - middle > 6.5 && lowMid > -23 && first >= 307;
    if (backLead > 5 && (shoulder > -17 || lowMid > -18) && lowMid - middle > 3.7 && roundedLow) {
      return { level, vowel: "o", confidence: 0.74 };
    }
    if (first > 0 && first < 451 && shoulder > -17 && (backLead > 4.9 && (back > -26 || secondLow > 0) || secondLow >= 1050 && frontRise < 6)) {
      return { level, vowel: "u", confidence: 0.7 };
    }
    return noVowel(level);
  }
  return {
    reset() {
      speakerScale = 0;
    },
    analyze(samples, sampleRate) {
      const level = audioLevel(samples, gain);
      if (!(level > 0.025) || !Number.isFinite(sampleRate) || sampleRate < 8e3) return noVowel(level);
      if (inputRate !== sampleRate) prepare(sampleRate);
      const length = decimate(samples);
      if (!length) return noVowel(level);
      const pitch2 = voicedPitch(length);
      if (!pitch2 || !estimateEnvelope(length) || !hasVoicedHarmonics(pitch2, length)) return noVowel(level);
      const scale = clamp5(1 + (pitch2 - 145) * 85e-5, 0.93, 1.12);
      speakerScale = speakerScale ? speakerScale + 0.06 * (scale - speakerScale) : scale;
      measureBands(length);
      return classify(level);
    }
  };
}

// packages/runtime/src/format/manifest.ts
function parseManifest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("avatar.json: expected an object");
  }
  const value = input, errors = [];
  if (value.format !== "mesh-avatar") errors.push('avatar.json.format: expected "mesh-avatar"');
  if (value.version !== 1) errors.push(`avatar.json.version: unsupported version ${JSON.stringify(value.version) ?? "missing"} (expected 1)`);
  if (typeof value.name !== "string" || !value.name.trim()) errors.push("avatar.json.name: expected a non-empty string");
  const manifest = { format: "mesh-avatar", version: 1, name: value.name };
  for (const key of ["author", "license", "thumbnail", "source"]) {
    if (value[key] === void 0) continue;
    if (typeof value[key] !== "string") errors.push(`avatar.json.${key}: expected a string`);
    else manifest[key] = value[key];
  }
  if (value.studio !== void 0) {
    const studio2 = value.studio;
    if (!studio2 || typeof studio2 !== "object" || Array.isArray(studio2) || !("version" in studio2) || typeof studio2.version !== "string" || !studio2.version.trim()) {
      errors.push("avatar.json.studio.version: expected a non-empty string");
    } else manifest.studio = { version: studio2.version };
  }
  if (value.lipSync !== void 0) {
    try {
      manifest.lipSync = parseLipSyncSettings(value.lipSync);
    } catch (error) {
      errors.push(`avatar.json.lipSync: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (value.expressions !== void 0) {
    try {
      manifest.expressions = parseExpressionSettings(value.expressions);
    } catch (error) {
      errors.push(`avatar.json.expressions: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (value.customExpressions !== void 0) {
    try {
      manifest.customExpressions = parseCustomExpressions(value.customExpressions);
    } catch (error) {
      errors.push(`avatar.json.customExpressions: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return manifest;
}
function defaultManifest(name) {
  return parseManifest({ format: "mesh-avatar", version: 1, name });
}

// packages/runtime/src/format/validate.ts
var object2 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var numbers = (value, length) => Array.isArray(value) && value.length === length && value.every((n) => typeof n === "number" && Number.isFinite(n));
var own = (value, key) => Object.hasOwn(value, key);
function validateAvatarFiles(files) {
  const errors = [];
  function json2(path, required = true) {
    if (!own(files, path)) {
      if (required) errors.push(`${path}: missing file`);
      return;
    }
    const data = files[path];
    if (!(data instanceof Uint8Array)) {
      errors.push(`${path}: JSON bytes are required`);
      return;
    }
    let value;
    try {
      value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data));
    } catch {
      errors.push(`${path}: invalid UTF-8 JSON`);
      return;
    }
    if (!object2(value)) {
      errors.push(`${path}: expected an object`);
      return;
    }
    return value;
  }
  function version(value, path, legacy = true) {
    if (value.version === 1 || legacy && value.version === void 0) return true;
    errors.push(`${path}.version: unsupported version ${JSON.stringify(value.version) ?? "missing"} (expected 1)`);
    return false;
  }
  function image(path) {
    if (!own(files, path)) {
      errors.push(`${path}: missing file`);
      return;
    }
    const data = files[path], size = data instanceof Uint8Array ? data.byteLength : data?.size;
    if (!Number.isSafeInteger(size) || size <= 0) errors.push(`${path}: expected a non-empty file`);
  }
  function layers(value, path, directory, size) {
    if (!object2(value)) {
      errors.push(`${path}.layers: expected a layer rectangle map`);
      return;
    }
    for (const [name, rect] of Object.entries(value)) {
      const field = `${path}.layers.${name}`;
      if (!/^[A-Za-z0-9_-]+$/.test(name)) {
        errors.push(`${field}: expected a safe layer name (letters, digits, hyphens or underscores)`);
        continue;
      }
      if (!numbers(rect, 4) || !rect.every(Number.isInteger) || rect[0] < 0 || rect[1] < 0 || rect[2] <= 0 || rect[3] <= 0) {
        errors.push(`${field}: expected [x, y, width, height] with non-negative integer origins and positive integer dimensions`);
      } else if (size && (rect[0] + rect[2] > size[0] || rect[1] + rect[3] > size[1])) {
        errors.push(`${field}: rectangle must stay inside the image`);
      }
      image(`${directory}/${name}.png`);
    }
    return value;
  }
  function build(value, path) {
    if (typeof value.build !== "string" || !value.build.trim()) errors.push(`${path}.build: expected a non-empty string`);
  }
  const manifest = json2("avatar.json", false);
  if (manifest) {
    try {
      parseManifest(manifest);
    } catch (error) {
      errors.push(error.message);
    }
  }
  const rawRig = json2("rig.json");
  let rig;
  if (rawRig && version(rawRig, "rig.json", false)) {
    const problems2 = validateRig(rawRig);
    errors.push(...problems2.map((error) => `rig.json: ${error}`));
    if (!problems2.length) rig = rawRig;
  }
  image("built/base.png");
  image("built/hairmask.png");
  if (rig?.cloth?.length) image("built/base_cloth.png");
  const meta = json2("built/layers.json");
  if (meta && version(meta, "built/layers.json")) {
    build(meta, "built/layers.json");
    let size;
    if (!numbers(meta.size, 2) || !meta.size.every((n) => Number.isInteger(n) && n > 0)) {
      errors.push("built/layers.json.size: expected [width, height] with positive integer dimensions");
    } else {
      size = meta.size;
      if (rig && (size[0] !== rig.image.width || size[1] !== rig.image.height)) errors.push("built/layers.json.size: must match rig.json.image");
    }
    const rectangles = layers(meta.layers, "built/layers.json", "built", size);
    if (rig && rectangles) {
      const required = [
        ...rig.eyes.flatMap((_, i2) => ["ball", "low", "crease", "lash"].map((part) => `eye${i2}_${part}`)),
        ...rig.hand ? ["hand"] : [],
        ...(rig.accessories ?? []).map((part) => part.name),
        ...(rig.cloth ?? []).map((part) => `cloth_${part.name}`)
      ];
      for (const name of required) if (!own(rectangles, name)) errors.push(`built/layers.json.layers.${name}: missing required layer`);
    }
    if (!Array.isArray(meta.eyes) || meta.eyes.length !== 2) {
      errors.push("built/layers.json.eyes: expected two eye curves");
    } else meta.eyes.forEach((eye, i2) => {
      const path = `built/layers.json.eyes[${i2}]`;
      if (!object2(eye)) {
        errors.push(`${path}: expected an object`);
        return;
      }
      const span = numbers([eye.x0, eye.x1], 2) && eye.x0 < eye.x1;
      if (!span) errors.push(`${path}: expected finite x0 < x1`);
      for (const key of ["top", "bot"]) {
        if (!numbers(eye[key], 24)) errors.push(`${path}.${key}: expected 24 finite numbers`);
      }
      if (numbers(eye.top, 24) && numbers(eye.bot, 24) && eye.top.some((y, k) => y > eye.bot[k])) {
        errors.push(`${path}.top: must not exceed bottom curve`);
      }
      if (rig) for (const key of ["x0", "x1", "top", "bot"]) {
        const a = eye[key], b = rig.eyes[i2][key];
        const same = Array.isArray(b) ? numbers(a, b.length) && a.every((n, k) => n === b[k]) : a === b;
        if (!same) errors.push(`${path}.${key}: must match rig.json.eyes[${i2}].${key}`);
      }
    });
  }
  const sprites = json2("built/sprites/sprites.json", false);
  if (sprites && version(sprites, "built/sprites/sprites.json")) {
    build(sprites, "built/sprites/sprites.json");
    layers(sprites.layers, "built/sprites/sprites.json", "built/sprites", rig ? [rig.image.width, rig.image.height] : void 0);
  }
  const overlays = json2("built/overlays/overlays.json", false);
  if (overlays && version(overlays, "built/overlays/overlays.json")) {
    if (!Array.isArray(overlays.overlays)) errors.push("built/overlays/overlays.json.overlays: expected an array");
    else {
      const seen = /* @__PURE__ */ new Set();
      for (const [i2, item] of overlays.overlays.entries()) {
        const path = `built/overlays/overlays.json.overlays[${i2}]`;
        if (!object2(item) || typeof item.name !== "string" || !/^[A-Za-z0-9_-]+$/.test(item.name) || typeof item.file !== "string" || !/^[A-Za-z0-9_-]+\.png$/.test(item.file)) {
          errors.push(`${path}: expected { name, file } with safe names`);
          continue;
        }
        if (seen.has(item.name)) errors.push(`${path}.name: duplicate overlay name`);
        seen.add(item.name);
        image(`built/overlays/${item.file}`);
      }
    }
  }
  return errors;
}

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0;
  if (!sl || st.f && !st.l)
    return buf || new u8(0);
  var noBuf = !buf;
  var resize = noBuf || st.i != 2;
  var noSt = st.i;
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  var tbts = sl * 8;
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, t), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final);
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i2 = 0; i2 < d.length; ++i2) {
    if (d[i2])
      t.push({ s: i2, f: d[i2] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (!s)
    return { t: et, l: 0 };
  if (s == 1) {
    var v = new u8(t[0].s + 1);
    v[t[0].s] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i22].f ? i0++ : i22++];
    r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i2 = 1; i2 < s; ++i2) {
    if (t2[i2].s > maxSym)
      maxSym = t2[i2].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i2 = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i2 < s; ++i2) {
      var i2_1 = t2[i2].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i2].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i2;
    }
    for (; i2 >= 0 && dt; --i2) {
      var i2_3 = t2[i2].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i2 = 1; i2 <= s; ++i2) {
    if (c[i2] == cln && i2 != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i2];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i2 = 0; i2 < cl.length; ++i2)
    l += cf[i2] * cl[i2];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s & 255;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i2 = 0; i2 < s; ++i2)
    out[o + i2 + 4] = dat[i2];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i2 = 0; i2 < lclt.length; ++i2)
    ++lcfreq[lclt[i2] & 31];
  for (var i2 = 0; i2 < lcdt.length; ++i2)
    ++lcfreq[lcdt[i2] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i2 = 0; i2 < nlcc; ++i2)
      wbits(out, p + 3 * i2, lct[clim[i2]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i2 = 0; i2 < clct.length; ++i2) {
        var len = clct[i2] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i2] >> 5 & 127), p += clct[i2] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i2 = 0; i2 < li; ++i2) {
    var sym = syms[i2];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z || dat.length;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i3) {
      return (dat[i3] ^ dat[i3 + 1] << bs1_1 ^ dat[i3 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i2 = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
    for (; i2 + 2 < s; ++i2) {
      var hv = hsh(i2);
      var imod = i2 & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i2) {
        var rem = s - i2;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i2 - bs, pos);
          li = lc_1 = eb = 0, bs = i2;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i2 - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i2);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i2 + l] == dat[i2 + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i2 + nl] == dat[i2 + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i2 - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i2 + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i2];
          ++lf[dat[i2]];
        }
      }
    }
    for (i2 = Math.max(i2, wi); i2 < s; ++i2) {
      syms[li++] = dat[i2];
      ++lf[dat[i2]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i2 - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i2, st.w = wi;
    }
  } else {
    for (var i2 = st.w || 0; i2 < s + lst; i2 += 65535) {
      var e = i2 + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i2, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ (function() {
  var t = new Int32Array(256);
  for (var i2 = 0; i2 < 256; ++i2) {
    var c = i2, k = 9;
    while (--k)
      c = (c & 1 && -306674912) ^ c >>> 1;
    t[i2] = c;
  }
  return t;
})();
var crc = function() {
  var c = -1;
  return {
    p: function(d) {
      var cr = c;
      for (var i2 = 0; i2 < d.length; ++i2)
        cr = crct[cr & 255 ^ d[i2]] ^ cr >>> 8;
      c = cr;
    },
    d: function() {
      return ~c;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
  var o = {};
  for (var k in a)
    o[k] = a[k];
  for (var k in b)
    o[k] = b[k];
  return o;
};
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
var wbytes = function(d, b, v) {
  for (; v; ++b)
    d[b] = v, v >>>= 8;
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var fltn = function(d, p, t, o) {
  for (var k in d) {
    var val = d[k], n = p + k, op = o;
    if (Array.isArray(val))
      op = mrg(o, val[1]), val = val[0];
    if (ArrayBuffer.isView(val))
      t[n] = [val, op];
    else {
      t[n += "/"] = [new u8(0), op];
      fltn(val, n, t, o);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i2 = 0; i2 < str.length; ++i2)
      ar_1[i2] = str.charCodeAt(i2);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i2 = 0; i2 < l; ++i2) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i2 << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i2);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var zh = function(d, b, z) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = strFromU8(d.subarray(b + 46, b + 46 + fnl), !(b2(d, b + 8) & 2048)), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, z, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), sc, su, fn, es + efl + b2(d, b + 32), off];
};
var z64hs = function(d, b, l, z, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (z && nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
    if (z < 2)
      err(13);
  }
  return [sc, su, off, 0];
};
var exfl = function(ex) {
  var le = 0;
  if (ex) {
    for (var k in ex) {
      var l = ex[k].length;
      if (l > 65535)
        err(9);
      le += l + 4;
    }
  }
  return le;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
  var fl2 = fn.length, ex = f.extra, col = co && co.length;
  var exl = exfl(ex);
  wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
  if (ce != null)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c != -1) {
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c < 0 ? -c - 2 : c);
    wbytes(d, b + 8, f.size);
  }
  wbytes(d, b + 12, fl2);
  wbytes(d, b + 14, exl), b += 16;
  if (ce != null) {
    wbytes(d, b, col);
    wbytes(d, b + 6, f.attrs);
    wbytes(d, b + 10, ce), b += 14;
  }
  d.set(fn, b);
  b += fl2;
  if (exl) {
    for (var k in ex) {
      var exf = ex[k], l = exf.length;
      wbytes(d, b, +k);
      wbytes(d, b + 2, l);
      d.set(exf, b + 4), b += 4 + l;
    }
  }
  if (col)
    d.set(co, b), b += col;
  return b;
};
var wzf = function(o, b, c, d, e) {
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c);
  wbytes(o, b + 10, c);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r = {};
  var files = [];
  fltn(data, "", r, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r) {
    var _a2 = r[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m = com && strToU8(com), ms = m && m.length;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c = crc();
    c.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c.d(),
      c: d,
      f,
      m,
      u: s != fn.length || m && com.length != ms,
      o,
      compression
    }));
    o += 30 + s + exl + l;
    tot += 76 + 2 * (s + exl) + (ms || 0) + l;
  }
  var out = new u8(tot + 22), oe = o, cdl = tot - o;
  for (var i2 = 0; i2 < files.length; ++i2) {
    var f = files[i2];
    wzh(out, f.o, f, f.f, f.u, f.c.length);
    var badd = 30 + f.f.length + exfl(f.extra);
    out.set(f.c, f.o + badd);
    wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m), o += 16 + badd + (f.m ? f.m.length : 0);
  }
  wzf(out, o, files.length, cdl, oe);
  return out;
}
function unzipSync(data, opts) {
  var files = {};
  var e = data.length - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (!e || data.length - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  if (!c)
    return {};
  var o = b4(data, e + 16);
  var z = b4(data, e - 20) == 117853008;
  if (z) {
    var ze = b4(data, e - 12);
    z = b4(data, ze) == 101075792;
    if (z) {
      c = b4(data, ze + 32);
      o = b4(data, ze + 48);
    }
  }
  var fltr = opts && opts.filter;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data, o, z), c_2 = _a2[0], sc = _a2[1], su = _a2[2], fn = _a2[3], no = _a2[4], off = _a2[5], b = slzh(data, off);
    o = no;
    if (!fltr || fltr({
      name: fn,
      size: sc,
      originalSize: su,
      compression: c_2
    })) {
      if (!c_2)
        files[fn] = slc(data, b, b + sc);
      else if (c_2 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_2);
    }
  }
  return files;
}

// packages/runtime/src/format/zip.ts
var MAX_ENTRIES = 200;
var MAX_SIZE = 64 * 1024 * 1024;
var decoder = new TextDecoder("utf-8", { fatal: true });
function checkEntryName(name) {
  if (!name || name.startsWith("/") || /^[A-Za-z]:/.test(name) || name.includes("\\") || name.includes("\0") || name.split("/").includes("..")) {
    throw new Error(`ZIP entry ${JSON.stringify(name)}: path must be relative, without .. or backslashes`);
  }
}
function entries(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const invalid = (name = "(archive)") => {
    throw new Error(`ZIP entry ${JSON.stringify(name)}: invalid or truncated ZIP`);
  };
  const u162 = (offset) => offset >= 0 && offset + 2 <= data.length ? view.getUint16(offset, true) : invalid();
  const u32 = (offset) => offset >= 0 && offset + 4 <= data.length ? view.getUint32(offset, true) : invalid();
  let end = data.length - 22;
  for (; end >= Math.max(0, data.length - 65557); end--) {
    if (u32(end) === 101010256 && end + 22 + u162(end + 20) === data.length) break;
  }
  if (end < 0 || end < data.length - 65557) invalid();
  if (u162(end + 4) || u162(end + 6) || u162(end + 8) !== u162(end + 10)) invalid();
  const count2 = u162(end + 10), directory = u32(end + 16), directoryEnd = directory + u32(end + 12);
  if (directoryEnd !== end) invalid();
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  let position = directory;
  for (let i2 = 0; i2 < count2; i2++) {
    if (position + 46 > directoryEnd || u32(position) !== 33639248) invalid();
    const length = u162(position + 28), next2 = position + 46 + length + u162(position + 30) + u162(position + 32);
    if (next2 > directoryEnd) invalid();
    let name;
    try {
      name = decoder.decode(data.subarray(position + 46, position + 46 + length));
    } catch {
      throw new Error("ZIP entry (invalid UTF-8 name): invalid filename");
    }
    checkEntryName(name);
    if (i2 >= MAX_ENTRIES) throw new Error(`ZIP entry ${JSON.stringify(name)}: more than ${MAX_ENTRIES} entries`);
    if (seen.has(name)) throw new Error(`ZIP entry ${JSON.stringify(name)}: duplicate entry`);
    seen.add(name);
    const size = u32(position + 24), compressed = u32(position + 20), offset = u32(position + 42);
    if (size > MAX_SIZE || compressed > MAX_SIZE) throw new Error(`ZIP entry ${JSON.stringify(name)}: exceeds 64 MB`);
    if (u162(position + 10) !== 0) throw new Error(`ZIP entry ${JSON.stringify(name)}: expected stored compression (method 0)`);
    if (u162(position + 8) & 1) throw new Error(`ZIP entry ${JSON.stringify(name)}: encrypted entries are not supported`);
    if (compressed !== size || offset + 30 > directory || u32(offset) !== 67324752) invalid(name);
    const start = offset + 30 + u162(offset + 26) + u162(offset + 28);
    if (start + size > directory || u162(offset + 8) !== 0 || u162(offset + 6) !== u162(position + 8)) invalid(name);
    let localName;
    try {
      localName = decoder.decode(data.subarray(offset + 30, offset + 30 + u162(offset + 26)));
    } catch {
      invalid(name);
    }
    if (localName !== name) invalid(name);
    result.push({ name, offset, start, size, central: position });
    position = next2;
  }
  if (position !== directoryEnd) invalid();
  return { files: result };
}
function unpackAvatar(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  const directory = entries(data);
  const extracted = unzipSync(data, { filter: (entry) => entry.name !== "__proto__" });
  const files = /* @__PURE__ */ Object.create(null);
  for (const entry of directory.files) {
    const bytes = entry.name === "__proto__" ? data.slice(entry.start, entry.start + entry.size) : extracted[entry.name];
    if (!(bytes instanceof Uint8Array) || bytes.length !== entry.size) throw new Error(`ZIP entry ${JSON.stringify(entry.name)}: invalid size`);
    files[entry.name] = bytes;
  }
  return files;
}
function packAvatar(files, options = {}) {
  const existing = Object.hasOwn(files, "avatar.json") ? files["avatar.json"] : void 0;
  const manifest = existing ? parseManifest(JSON.parse(decoder.decode(existing))) : defaultManifest("Avatar");
  const bytes = existing && !options.manifest ? existing : new TextEncoder().encode(JSON.stringify(parseManifest({ ...manifest, ...options.manifest }), null, 2) + "\n");
  const packed = /* @__PURE__ */ Object.create(null);
  packed["avatar.json"] = bytes;
  for (const [name, data] of Object.entries(files)) if (name !== "avatar.json") packed[name] = data;
  for (const [i2, [name, data]] of Object.entries(packed).entries()) {
    checkEntryName(name);
    if (i2 >= MAX_ENTRIES) throw new Error(`ZIP entry ${JSON.stringify(name)}: more than ${MAX_ENTRIES} entries`);
    if (data.byteLength > MAX_SIZE) throw new Error(`ZIP entry ${JSON.stringify(name)}: exceeds 64 MB`);
  }
  const errors = validateAvatarFiles(packed);
  if (errors.length) throw new Error(errors.join("\n"));
  let alias = "proto0000";
  for (let i2 = 0; Object.hasOwn(packed, alias); i2++) alias = `proto${String(i2 + 1).padStart(4, "0")}`;
  const input = Object.fromEntries(Object.entries(packed).map(([name, data]) => [name === "__proto__" ? alias : name, data]));
  const archive = zipSync(input, { level: 0 });
  if (Object.hasOwn(packed, "__proto__")) {
    const entry = entries(archive).files.find((entry2) => entry2.name === alias);
    const name = new TextEncoder().encode("__proto__");
    archive.set(name, entry.offset + 30);
    archive.set(name, entry.central + 46);
  }
  const directory = entries(archive);
  const first = directory.files.find((entry) => entry.name === "avatar.json");
  if (first.offset !== 0) {
    const length = first.start + first.size - first.offset;
    const reordered = new Uint8Array(archive.length);
    reordered.set(archive.subarray(first.offset, first.offset + length));
    reordered.set(archive.subarray(0, first.offset), length);
    reordered.set(archive.subarray(first.offset + length), first.offset + length);
    const view = new DataView(reordered.buffer);
    for (const entry of directory.files) view.setUint32(entry.central + 42, entry === first ? 0 : entry.offset < first.offset ? entry.offset + length : entry.offset, true);
    return reordered;
  }
  return archive;
}

// packages/runtime/src/format/open.ts
var decode = (bytes) => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
function json(bytes, path) {
  try {
    return decode(bytes);
  } catch {
    throw new Error(`${path}: invalid UTF-8 JSON`);
  }
}
function assetNames(layers, sprites, overlays, rig) {
  return [
    "layers.json",
    "base.png",
    "hairmask.png",
    ...rig?.cloth?.length ? ["base_cloth.png"] : [],
    ...Object.keys(layers?.layers ?? {}).map((name) => `${name}.png`),
    ...sprites ? ["sprites/sprites.json", ...Object.keys(sprites.layers ?? {}).map((name) => `sprites/${name}.png`)] : [],
    // malformed entries are left to validateAvatarFiles, which reports them
    ...overlays ? ["overlays/overlays.json", ...(Array.isArray(overlays.overlays) ? overlays.overlays : []).flatMap((item) => typeof item?.file === "string" ? [`overlays/${item.file}`] : [])] : []
  ];
}
function assertValid(files) {
  const errors = validateAvatarFiles(files);
  if (errors.length) throw new Error(errors.join("\n"));
}
function isPackage(source) {
  return !!source && typeof source === "object" && "manifest" in source && "rig" in source && "assets" in source && "release" in source;
}
function fromArchive(data) {
  const files = unpackAvatar(data);
  if (!Object.hasOwn(files, "avatar.json")) throw new Error("avatar.json: missing file in .mavatar archive");
  assertValid(files);
  const manifest = parseManifest(json(files["avatar.json"], "avatar.json"));
  const rig = parseRig(json(files["rig.json"], "rig.json"));
  const overlays = files["built/overlays/overlays.json"] ? json(files["built/overlays/overlays.json"], "built/overlays/overlays.json") : void 0;
  const names2 = assetNames(
    json(files["built/layers.json"], "built/layers.json"),
    files["built/sprites/sprites.json"] ? json(files["built/sprites/sprites.json"], "built/sprites/sprites.json") : void 0,
    overlays,
    rig
  );
  const assets = {}, urls = [];
  const release = () => {
    urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  };
  try {
    for (const name of new Set(names2)) {
      const url = URL.createObjectURL(new Blob([new Uint8Array(files[`built/${name}`])], { type: name.endsWith(".json") ? "application/json" : "image/png" }));
      urls.push(url);
      assets[name] = url;
    }
  } catch (error) {
    release();
    throw error;
  }
  return { manifest, rig, assets, release };
}
async function openAvatar(source, options = {}) {
  if (isPackage(source)) return source;
  if (source instanceof Blob) return fromArchive(await source.arrayBuffer());
  if (source instanceof ArrayBuffer || source instanceof Uint8Array) return fromArchive(source);
  const url = new URL(source, typeof location === "undefined" ? void 0 : location.href);
  if (/\.mavatar$/i.test(url.pathname)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`.mavatar: could not load (${response.status})`);
    return fromArchive(await response.arrayBuffer());
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  const fileUrl = (path) => {
    const result = new URL(url);
    result.pathname += path.split("/").map(encodeURIComponent).join("/");
    if (options.version !== void 0) result.searchParams.set("v", String(options.version));
    return result.href;
  };
  const files = {};
  async function read2(path, optional = false) {
    const response = await fetch(fileUrl(path));
    if (optional && (response.status === 404 || response.ok && response.headers.get("content-type")?.includes("text/html"))) return;
    if (!response.ok) throw new Error(`${path}: could not load (${response.status})`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    files[path] = bytes;
    return json(bytes, path);
  }
  const rigFile = options.rigFile ?? "rig.json";
  checkEntryName(rigFile);
  const [raw, metadata, manifest, sprites, overlays] = await Promise.all([
    read2(rigFile),
    read2("built/layers.json"),
    read2("avatar.json", true),
    read2("built/sprites/sprites.json", true),
    read2("built/overlays/overlays.json", true)
  ]);
  if (Array.isArray(raw?.eyes) && Array.isArray(metadata?.eyes)) {
    raw.eyes = raw.eyes.map((eye, i2) => {
      if (!eye || typeof eye !== "object") return eye;
      const filled = { ...eye };
      for (const key of ["x0", "x1", "top", "bot"]) if (filled[key] === void 0) filled[key] = metadata.eyes[i2]?.[key];
      return filled;
    });
  }
  files["rig.json"] = new TextEncoder().encode(JSON.stringify(raw));
  const names2 = assetNames(metadata, sprites, overlays, raw);
  for (const name2 of names2) if (name2.endsWith(".png")) files[`built/${name2}`] = { size: 1 };
  assertValid(files);
  const rig = parseRig(raw);
  const assets = Object.fromEntries(names2.map((name2) => [name2, fileUrl(`built/${name2}`)]));
  const name = decodeURIComponent(url.pathname.split("/").filter(Boolean).at(-1) ?? "Avatar");
  return { manifest: manifest === void 0 ? defaultManifest(name) : parseManifest(manifest), rig, assets, release() {
  } };
}

// work/lite/studio.js
var $ = (s) => document.querySelector(s);
var all = (s) => Array.from(document.querySelectorAll(s));
var stage = $("#stage");
function press(b, v) {
  b.setAttribute("aria-pressed", String(!!v));
}
var timer;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => el.hidden = true, 3100);
}
var read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem("xingjing:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
var save = (key, value) => localStorage.setItem("xingjing:" + key, JSON.stringify(value));
function button(parent, label, fn) {
  let b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  $(parent).append(b);
  return b;
}
function toggle(id, on, fn) {
  let b = $(id);
  press(b, on);
  b.onclick = () => {
    on = !on;
    press(b, on);
    fn(on);
  };
}
function slide(parent, label, obj, key, min, max2, step, cb, unit2 = "%") {
  const line2 = document.createElement("label"), el = document.createElement("input"), v = document.createElement("span");
  line2.className = "slide";
  el.type = "range";
  el.min = min;
  el.max = max2;
  el.step = step;
  el.setAttribute("aria-label", label);
  const sync = () => {
    el.value = obj[key];
    v.textContent = (unit2 === "%" ? Math.round(obj[key] * 100) : Number(obj[key].toFixed(2))) + unit2;
  };
  el.oninput = () => {
    obj[key] = +el.value;
    sync();
    cb?.();
  };
  line2.append(label, el, v);
  $(parent).append(line2);
  sync();
  return sync;
}
var names = { neutral: "\u81EA\u7136", smile: "\u5FAE\u7B11", shy: "\u5BB3\u7F9E", surprise: "\u60CA\u8BB6", halfLidded: "\u534A\u772F", angry: "\u751F\u6C14", sad: "\u96BE\u8FC7", wink: "\u7728\u773C" };
var moves = { nod: "\u70B9\u5934", tilt: "\u6B6A\u5934", think: "\u601D\u8003", giggle: "\u5077\u7B11", surprise: "\u5413\u4E00\u8DF3", shy: "\u5BB3\u7F9E", no: "\u6447\u5934", wink: "\u7728\u773C", greet: "\u6253\u62DB\u547C", lookAround: "\u73AF\u987E", glance: "\u4FA7\u76EE", sway: "\u6447\u6446", sigh: "\u53F9\u6C14", doze: "\u6253\u76F9", stretch: "\u4F38\u61D2\u8170", lean: "\u9760\u8FD1", hum: "\u54FC\u6B4C", tap: "\u6253\u62CD\u5B50", readNote: "\u770B\u7B14\u8BB0", waiting: "\u7B49\u5F85", spaceOut: "\u53D1\u5446" };
var clampSceneZoom = (value) => Math.max(0.6, Math.min(1.6, Number.isFinite(Number(value)) ? Number(value) : 1));
var PAD_SCALE_DEFAULT = 0.9;
var clampPadScale = (value) => Math.max(0.5, Math.min(1.5, Number.isFinite(Number(value)) ? Number(value) : PAD_SCALE_DEFAULT));
function studio(output2, camera2, swap) {
  let avatar, pkg, bytes, model = "default", busy = false, tab = 0, expression = "neutral", overlays = [], auto = true, sway = 1, manual = false, testing = false, lipTimer, latest = "", activeLight = 0, dirty = false;
  const library = read("models", {}), slots = read("lights", []), light = { ...DEFAULT_LIGHTING }, lip = {}, view = { zoom: 1, x: 0, y: 0, sceneZoom: clampSceneZoom(read("sceneZoom", 1)), padScale: clampPadScale(read("padScale", PAD_SCALE_DEFAULT)) }, options = { mirror: true, sensitivity: 1.16, smoothing: 0.22, bodyTracking: false, armsTracking: false }, svg = $("#handles");
  const state = { options, vowels: true, get auto() {
    return auto;
  }, get manual() {
    return manual;
  }, get testing() {
    return testing;
  }, get editing() {
    return !output2 && tab === 3 && $("#rigBox").open;
  }, get id() {
    return model;
  }, sceneZoom: () => view.sceneZoom, padScale: () => view.padScale };
  function updateTabs(i2) {
    if (i2 === 3 && $("#scene").getAttribute("aria-pressed") === "true") $("#scene").click();
    tab = i2;
    all("nav button").forEach((b, j) => press(b, j === i2));
    all(".panel").forEach((p, j) => p.hidden = i2 !== j);
    stage.classList.toggle("edit", i2 === 3);
    handles();
  }
  all("nav button").forEach((b, i2) => b.onclick = () => updateTabs(i2));
  function selectFace(id) {
    expression = id;
    avatar?.setExpression(id, { parameters: !output2 });
    for (const b of all("#faces button")) press(b, b.dataset.id === id);
  }
  function wireModel() {
    $("#faces").replaceChildren();
    $("#moves").replaceChildren();
    $("#extra").replaceChildren();
    avatar.expressions.forEach(({ id, label, custom }, i2) => {
      const b = button("#faces", custom ? label : names[id] || label, () => {
        $("#custom").open = false;
        selectFace(id);
      });
      b.dataset.id = id;
      if (i2 < 8) {
        const key = document.createElement("small");
        key.textContent = i2 + 1;
        b.prepend(key);
      }
    });
    avatar.motions.forEach(({ id, label }, i2) => {
      const b = button(i2 < 6 ? "#moves" : "#extra", moves[id] || label, () => {
        manual = true;
        avatar.play(id);
      });
      b.dataset.id = id;
    });
    avatar.onMotion((id) => {
      if (!id) manual = false;
      for (const b of all("#moves button,#extra button")) press(b, b.dataset.id === id);
    });
    options.armsTracking = !!pkg.rig.arms;
    $("#support").textContent = "\u5F53\u524D\u89D2\u8272\u53EF\u8DDF\u968F\u4E0A\u534A\u8EAB" + (pkg.rig.arms ? "\u3001\u624B\u81C2" : "") + (pkg.rig.legs ? "\u3001\u817F\u90E8" : "") + "\u3002\u5F00\u542F\u540E\u8BF7\u91CD\u65B0\u6821\u51C6\u3002";
    $("#lip").replaceChildren();
    for (const [label, key] of [["\u5F20\u5634\u5E45\u5EA6", "openness"], ["\u95ED\u5634\u901F\u5EA6", "closeSpeed"], ["\u53E3\u578B\u53D8\u5316", "granularity"]]) slide("#lip", label, lip, key, 0, 1, 0.01, () => {
      avatar.setLipSync(lip);
      dirty = true;
    });
    $("#layers").replaceChildren();
    const url = pkg.assets["overlays/overlays.json"], owner = pkg;
    if (url) fetch(url).then((r) => r.json()).then((sheet) => {
      if (pkg !== owner) return;
      for (const o of sheet.overlays) {
        const b = button("#layers", o.name, () => {
          overlays = overlays.includes(o.name) ? overlays.filter((k) => k !== o.name) : [...overlays, o.name];
          avatar.setOverlays(overlays);
          press(b, overlays.includes(o.name));
        });
        b.className = "mini";
      }
    }).catch(() => {
    });
    selectFace(expression);
    refreshRig();
  }
  async function install(next2, data, key, rig = next2.rig, isEdit = false) {
    const canvas = document.createElement("canvas"), manifest = next2.manifest;
    const av2 = await createMeshAvatar(canvas, { rig, assets: next2.assets, manual: true, lipSync: isEdit ? lip : manifest.lipSync, customExpressions: manifest.customExpressions, expressions: manifest.expressions });
    $("canvas").replaceWith(canvas);
    avatar?.destroy();
    if (pkg !== next2) pkg?.release();
    avatar = av2;
    pkg = next2;
    swap(av2);
    bytes = data;
    model = key;
    manual = testing = false;
    clearTimeout(lipTimer);
    if (!isEdit) {
      needsBuild = false;
      original = structuredClone(next2.rig);
      history = [];
      dirty = false;
      expression = "neutral";
      overlays = [];
      Object.assign(lip, { openness: 0.5, closeSpeed: 0.5, granularity: 0.5 }, manifest.lipSync);
      delete lip.preset;
      Object.assign(view, { zoom: 1, x: 0, y: 0 });
      syncView.forEach((f) => f());
    }
    pkg.rig = rig;
    avatar.setSwayGain(sway);
    avatar.setLighting(light);
    avatar.setOverlays(overlays);
    latest = "";
    if (!output2) {
      wireModel();
      modelList();
      save("current", key);
    }
    viewport();
    handles();
  }
  function modelList() {
    const el = $("#models");
    el.replaceChildren(new Option("\u661F\u955C \xB7 \u7CBE\u4FEE\u7248", "default"));
    for (const [k, v] of Object.entries(library)) el.add(new Option(v, k));
    el.value = model;
  }
  async function load(key) {
    if (busy) return;
    busy = true;
    try {
      if (key !== "default" && !/^[a-f0-9]{64}$/.test(key)) throw Error();
      const res = await fetch(key === "default" ? "/default.mavatar" : "/models/" + key);
      if (!res.ok) throw Error();
      const data = new Uint8Array(await res.arrayBuffer()), next2 = await openAvatar(data);
      await install(next2, data, key);
    } finally {
      busy = false;
    }
  }
  async function register(data, label) {
    if (data.length > 64 * 1024 * 1024) throw Error();
    const res = await fetch("/models/", { method: "POST", headers: { "Content-Type": "application/x-mavatar" }, body: data });
    if (!res.ok) throw Error();
    const id = await res.text();
    library[id] = label;
    save("models", library);
    return id;
  }
  const discard = () => !dirty || confirm("\u5207\u6362\u540E\u4F1A\u4E22\u5931\u672A\u4FDD\u5B58\u7684\u7ED1\u5B9A\u548C\u53E3\u578B\u4FEE\u6539\u3002\u7EE7\u7EED\u5207\u6362\uFF1F");
  $("#models").onchange = async (e) => {
    let id = e.target.value;
    if (!busy && discard()) try {
      await load(id);
    } catch {
      toast("\u65E0\u6CD5\u52A0\u8F7D\u6B64\u89D2\u8272\uFF0C\u5DF2\u4FDD\u7559\u5F53\u524D\u89D2\u8272\u3002");
    }
    modelList();
  };
  $("#import").onclick = () => {
    if (!busy && discard()) $("#file").click();
  };
  $("#file").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f || busy) return;
    busy = true;
    try {
      if (f.size > 64 * 1024 * 1024) throw Error();
      const data = new Uint8Array(await f.arrayBuffer()), next2 = await openAvatar(data);
      const key = await register(data, f.name.replace(/\.mavatar$/i, ""));
      await install(next2, data, key);
      toast("\u89D2\u8272\u5DF2\u52A0\u5165\u672C\u5730\u89D2\u8272\u5E93");
    } catch (err2) {
      console.warn(err2);
      toast("\u5BFC\u5165\u5931\u8D25\uFF0C\u8BF7\u9009\u62E9\u5B8C\u6574\u7684 .mavatar \u6587\u4EF6\uFF08\u6700\u5927 64 MB\uFF09\u3002");
    } finally {
      busy = false;
    }
  };
  $("#export").onclick = async () => {
    if (needsBuild) return toast("\u8BF7\u5148\u5728\u7F16\u8F91\u89D2\u8272\u7ED1\u5B9A\u4E2D\u91CD\u5EFA\u773C\u90E8\u56FE\u5C42\u3002");
    if (!pkg || busy) return;
    busy = true;
    try {
      const files = unpackAvatar(bytes);
      files["rig.json"] = new TextEncoder().encode(JSON.stringify(pkg.rig, null, 2));
      const name = (library[model] || "\u661F\u955C") + "-\u526F\u672C", data = packAvatar(files, { manifest: { name, lipSync: { ...lip, preset: "custom" } } });
      const key = await register(data, name);
      model = key;
      bytes = data;
      dirty = false;
      history = [];
      original = structuredClone(pkg.rig);
      modelList();
      save("current", key);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data]));
      a.download = name + ".mavatar";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 15e3);
      toast("\u526F\u672C\u5DF2\u4FDD\u5B58\u5230\u89D2\u8272\u5E93\u5E76\u5BFC\u51FA");
    } catch (err2) {
      console.warn(err2);
      toast("\u5BFC\u51FA\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7ED1\u5B9A\u53C2\u6570\u3002");
    } finally {
      busy = false;
    }
  };
  toggle("#auto", true, (v) => auto = v);
  toggle("#vowels", true, (v) => {
    state.vowels = v;
    if (!v) avatar?.setVoiceVowel(null);
  });
  toggle("#mirror", true, (v) => {
    options.mirror = v;
    $("video").style.transform = v ? "scaleX(-1)" : "";
  });
  $("video").style.transform = "scaleX(-1)";
  toggle("#preview", false, (v) => {
    $("video").hidden = !v;
    if (v && !$("video").srcObject) toast("\u8BF7\u5728\u76F4\u64AD\u9875\u5F00\u542F\u6444\u50CF\u5934");
  });
  toggle("#body", false, (v) => {
    options.bodyTracking = v;
    camera2.setBodyTracking(v);
    toast(v ? "\u8EAB\u4F53\u8FFD\u8E2A\u5DF2\u5F00\u542F\uFF0C\u8BF7\u5728\u76F4\u64AD\u9875\u6821\u51C6" : "\u5DF2\u5173\u95ED\u8EAB\u4F53\u8FFD\u8E2A");
  });
  slide("#track", "\u7075\u654F\u5EA6", options, "sensitivity", 0.25, 2, 0.01);
  slide("#track", "\u5E73\u6ED1\u5EA6", options, "smoothing", 0, 1, 0.01);
  const phys = { gain: 1 };
  slide("#track", "\u53D1\u4E1D\u6446\u52A8", phys, "gain", 0, 2, 0.05, () => {
    sway = phys.gain;
    avatar?.setSwayGain(sway);
  });
  for (const v of ["a", "i", "u", "e", "o", "n"]) button("#testLip", v === "n" ? "\u95ED\u5634" : v.toUpperCase(), () => {
    if (!avatar) return;
    clearTimeout(lipTimer);
    testing = true;
    avatar.holdMouth(v);
    lipTimer = setTimeout(() => {
      testing = false;
      avatar.stopLipSync();
    }, 1100);
  });
  const sample = { eyeOpen: 1, eyeOpenL: 1, eyeSmile: 0, blush: 0, mouthOpen: 0, mouthForm: 0, gazeX: 0, gazeY: 0, pitch: 0 };
  for (const [k, label] of Object.entries({ eyeOpen: "\u753B\u9762\u5DE6\u773C", eyeOpenL: "\u753B\u9762\u53F3\u773C", eyeSmile: "\u7B11\u773C", blush: "\u816E\u7EA2", mouthOpen: "\u5F20\u5634", mouthForm: "\u5634\u578B", gazeX: "\u5DE6\u53F3\u89C6\u7EBF", gazeY: "\u4E0A\u4E0B\u89C6\u7EBF", pitch: "\u62AC\u5934" })) {
    const angle = k === "pitch";
    slide("#poseControls", label, sample, k, angle ? -30 : ["mouthForm", "gazeX", "gazeY"].includes(k) ? -1 : 0, angle ? 30 : 1, angle ? 1 : 0.01, null, angle ? "\xB0" : "%");
  }
  state.preview = () => tab === 1 && $("#custom").open ? { eyeROpen: sample.eyeOpen, eyeLOpen: sample.eyeOpenL, eyeSmile: sample.eyeSmile, eyeSmileL: sample.eyeSmile, blush: sample.blush, mouthOpen: sample.mouthOpen, mouthForm: sample.mouthForm, gazeX: sample.gazeX, gazeY: sample.gazeY, angleY: sample.pitch } : null;
  $("#custom").ontoggle = () => {
    if ($("#custom").open) selectFace("neutral");
  };
  $("#addExpr").onclick = async () => {
    if (!pkg || busy) return;
    if (needsBuild) return toast("\u8BF7\u5148\u91CD\u5EFA\u773C\u90E8\u56FE\u5C42");
    const label = $("#exprName").value.trim();
    if (!label) return toast("\u8BF7\u586B\u5199\u8868\u60C5\u540D\u79F0");
    busy = true;
    try {
      const id = "pose_" + Date.now(), name = (library[model] || "\u661F\u955C") + "\xB7" + label;
      const list = [...pkg.manifest.customExpressions || [], { name: id, label, parameters: { ...sample, eyeSmileL: sample.eyeSmile } }];
      const data = archive(name, list), next2 = await openAvatar(data);
      await install(next2, data, await register(data, name));
      $("#custom").open = false;
      $("#exprName").value = "";
      selectFace(id);
      toast("\u5DF2\u4FDD\u5B58\u8868\u60C5\u548C\u89D2\u8272\u526F\u672C");
    } catch (err2) {
      console.warn(err2);
      toast("\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u68C0\u67E5\u8868\u60C5\u540D\u79F0\u548C\u6570\u91CF\u3002");
    } finally {
      busy = false;
    }
  };
  const syncLight = [];
  function lighting() {
    avatar?.setLighting(light);
    press($("#lamp"), light.enabled);
    press($("#shadow"), light.shadow);
    for (const k of ["hue", "ambientColor"]) $("#" + k).value = colorHex(k === "hue" ? light.color : light.ambientColor);
    $("#mode").value = light.mode;
    const xy = light.x * 100 + "% " + light.y * 100 + "%";
    $("#pad").style.background = "radial-gradient(circle at " + xy + "," + colorHex(light.color) + ",#52766a 35%,#183931)";
    $("#pad span").style.left = light.x * 100 + "%";
    $("#pad span").style.top = light.y * 100 + "%";
    syncLight.forEach((f) => f());
  }
  function illuminate() {
    light.enabled = true;
    lighting();
  }
  $("#lamp").onclick = () => {
    light.enabled = !light.enabled;
    lighting();
  };
  $("#shadow").onclick = () => {
    light.shadow = !light.shadow;
    illuminate();
  };
  $("#hue").oninput = (e) => {
    light.color = parseInt(e.target.value.slice(1), 16);
    illuminate();
  };
  $("#ambientColor").oninput = (e) => {
    light.ambientColor = parseInt(e.target.value.slice(1), 16);
    illuminate();
  };
  $("#mode").onchange = (e) => {
    light.mode = e.target.value;
    illuminate();
  };
  const bound = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));
  const pad2 = $("#pad");
  pad2.onpointerdown = (e) => {
    pad2.setPointerCapture(e.pointerId);
    pad2.onpointermove(e);
  };
  pad2.onpointermove = (e) => {
    if (!pad2.hasPointerCapture(e.pointerId)) return;
    const r = pad2.getBoundingClientRect();
    light.x = bound((e.clientX - r.left) / r.width);
    light.y = bound((e.clientY - r.top) / r.height);
    illuminate();
  };
  for (const [i2, [key, label, max2 = 1, min = 0]] of [["intensity", "\u4EAE\u5EA6", 2], ["ambient", "\u73AF\u5883\u5149"], ["softness", "\u67D4\u548C\u5EA6"], ["rim", "\u8F6E\u5ED3\u5149"], ["strength", "\u6DF7\u5408\u5F3A\u5EA6"], ["z", "\u5149\u6E90\u9AD8\u5EA6", 2, 0.1], ["reach", "\u7167\u5C04\u8303\u56F4", 3, 0.2], ["detail", "\u7EB9\u7406\u7EC6\u8282"], ["specular", "\u9AD8\u5149"]].entries())
    syncLight.push(slide(i2 < 4 ? "#lights" : "#fine", label, light, key, min, max2, 0.01, illuminate));
  function slotsUI() {
    $("#slots").replaceChildren();
    for (let i2 = 0; i2 < 8; i2++) {
      const b = button("#slots", i2 + 1 + (slots[i2] ? " \xB7 \u5DF2\u5B58" : " \xB7 \u7A7A"), () => recall(i2));
      press(b, i2 === activeLight);
    }
    $("#saveLight").textContent = "\u4FDD\u5B58\u5230 " + (activeLight + 1);
  }
  function recall(i2) {
    activeLight = i2;
    if (slots[i2]) {
      Object.assign(light, slots[i2]);
      lighting();
      toast("\u5DF2\u5E94\u7528\u706F\u5149 " + (i2 + 1));
    } else toast("\u5DF2\u9009\u62E9\u7A7A\u9884\u8BBE " + (i2 + 1));
    slotsUI();
  }
  $("#saveLight").onclick = () => {
    slots[activeLight] = { ...light };
    save("lights", slots);
    slotsUI();
    toast("\u5DF2\u4FDD\u5B58\u706F\u5149 " + (activeLight + 1));
  };
  $("#resetLight").onclick = () => {
    Object.assign(light, DEFAULT_LIGHTING);
    lighting();
  };
  lighting();
  slotsUI();
  const syncSceneZoom = slide("#padOptions", "\u6574\u4F53\u7F29\u653E", view, "sceneZoom", 0.6, 1.6, 0.05, () => {
    save("sceneZoom", view.sceneZoom);
    viewport();
  }, "%");
  const sceneZoomLine = $("#padOptions").lastElementChild, sceneZoomReset = document.createElement("button");
  sceneZoomLine.querySelector("input").id = "sceneZoom";
  sceneZoomLine.querySelector("input").setAttribute("aria-label", "\u4EBA\u7269\u548C\u952E\u9F20\u6574\u4F53\u7F29\u653E");
  sceneZoomLine.querySelector("span").id = "sceneZoomValue";
  sceneZoomLine.classList.add("scene-scale");
  sceneZoomReset.id = "sceneZoomReset";
  sceneZoomReset.className = "mini";
  sceneZoomReset.textContent = "\u590D\u4F4D";
  sceneZoomReset.title = "\u6062\u590D 100%";
  sceneZoomReset.onclick = () => {
    view.sceneZoom = 1;
    syncSceneZoom();
    save("sceneZoom", view.sceneZoom);
    viewport();
  };
  sceneZoomLine.append(sceneZoomReset);
  const syncPadScale = slide("#padOptions", "\u952E\u9F20\u7F29\u653E", view, "padScale", 0.5, 1.5, 0.05, () => {
    save("padScale", view.padScale);
  }, "%");
  const padScaleLine = $("#padOptions").lastElementChild, padScaleReset = document.createElement("button");
  padScaleLine.querySelector("input").id = "padScale";
  padScaleLine.querySelector("input").setAttribute("aria-label", "\u952E\u76D8\u548C\u9F20\u6807\u5355\u72EC\u7F29\u653E");
  padScaleLine.querySelector("span").id = "padScaleValue";
  padScaleLine.classList.add("scene-scale");
  padScaleReset.id = "padScaleReset";
  padScaleReset.className = "mini";
  padScaleReset.textContent = "\u590D\u4F4D";
  padScaleReset.title = "\u6062\u590D\u9ED8\u8BA4 90%";
  padScaleReset.onclick = () => {
    view.padScale = PAD_SCALE_DEFAULT;
    syncPadScale();
    save("padScale", view.padScale);
  };
  padScaleLine.append(padScaleReset);
  if (!output2) addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  if (!output2) addEventListener("keydown", (e) => {
    if (state.scene || e.target.matches("input,select,textarea") || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^(Digit|Numpad)[1-8]$/.test(e.code)) return;
    const i2 = +e.code.slice(-1) - 1;
    if (e.shiftKey) recall(i2);
    else all("#faces button")[i2]?.click();
  });
  const syncView = [];
  let original, history = [], drag = null, transform2 = null, needsBuild = false;
  const part = $("#part");
  function guide() {
    const eye = ["opening", "roi"].includes(part.value);
    $("#rebuild").hidden = !eye && !needsBuild;
    $("#guide").textContent = eye ? "\u62D6\u52A8\u5706\u70B9\u540E\u91CD\u5EFA\u56FE\u5C42\u3002\u9700\u8981\u539F\u753B\u53CA\u672C\u673A uv \u4F9D\u8D56\uFF0C\u91CD\u5EFA\u6210\u529F\u4F1A\u751F\u6210\u72EC\u7ACB\u89D2\u8272\u3002" : "\u62D6\u52A8\u753B\u9762\u4E0A\u7684\u5706\u70B9\u5FAE\u8C03\u7ED1\u5B9A\uFF0C\u6A59\u8272\u70B9\u4E3A\u8F6C\u8F74\u3002\u5BFC\u51FA\u526F\u672C\u4FDD\u7559\u8C03\u6574\u3002";
    $("#rigControls").hidden = part.value !== "hair";
    handles();
  }
  part.onchange = guide;
  function archive(name, customExpressions = pkg.manifest.customExpressions) {
    const files = unpackAvatar(bytes);
    files["rig.json"] = new TextEncoder().encode(JSON.stringify(pkg.rig, null, 2));
    return packAvatar(files, { manifest: { name, customExpressions, lipSync: { ...lip, preset: "custom" } } });
  }
  $("#rebuild").onclick = async () => {
    if (!pkg || busy) return;
    if (!unpackAvatar(bytes)["source.png"]) return toast("\u6B64\u89D2\u8272\u672A\u5305\u542B\u539F\u753B\uFF0C\u65E0\u6CD5\u91CD\u5EFA\u3002");
    busy = true;
    const btn = $("#rebuild");
    btn.disabled = true;
    btn.textContent = "\u6B63\u5728\u672C\u673A\u91CD\u5EFA\u2026";
    try {
      const name = (library[model] || "\u661F\u955C") + "-\u91CD\u5EFA";
      const res = await fetch("/rebuild", { method: "POST", headers: { "Content-Type": "application/x-mavatar" }, body: archive(name) });
      if (res.status === 503) return toast("\u7F3A\u5C11 uv \u6216\u79BB\u7EBF\u4F9D\u8D56\uFF0C\u8BF7\u67E5\u770B\u4F7F\u7528\u8BF4\u660E\u3002");
      if (!res.ok) throw Error();
      const data = new Uint8Array(await res.arrayBuffer()), next2 = await openAvatar(data);
      await install(next2, data, await register(data, name));
      toast("\u56FE\u5C42\u5DF2\u91CD\u5EFA\u5E76\u53E6\u5B58\u4E3A\u65B0\u89D2\u8272");
    } catch (e) {
      console.warn(e);
      toast("\u91CD\u5EFA\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u8F6E\u5ED3\u53CA\u53D6\u6837\u8303\u56F4\u3002\u539F\u89D2\u8272\u5DF2\u4FDD\u7559\u3002");
    } finally {
      busy = false;
      btn.disabled = false;
      btn.textContent = "\u91CD\u5EFA\u773C\u90E8\u56FE\u5C42";
    }
  };
  state.setScene = (mode) => {
    if (mode !== state.scene) {
      state.scene = mode;
      viewport();
    }
  };
  function viewport() {
    if (!pkg) return;
    const { width: W, height: H } = pkg.rig.image, w = stage.clientWidth, h = stage.clientHeight;
    if (state.scene) {
      const s = clampSceneZoom(view.sceneZoom), k = Math.min(w / 1120, h / 1032) * s, scale2 = k * 796 / H * view.zoom;
      transform2 = { scale: scale2, x: W / 2 - (w / 2 + 72 * k + w * view.x * s) / scale2, y: -(h / 2 - 482 * k + h * view.y * s) / scale2 };
      avatar.setViewport(transform2);
      handles();
      return;
    }
    const scale = Math.min(w / (W * (1 + 2 * (pkg.rig.view.padSide || 0))), h / (H * (1 + (pkg.rig.view.padTop || 0)))) * view.zoom;
    const x2 = W / 2 - w * (0.5 + view.x) / scale, y = H - h * (1 + view.y) / scale;
    transform2 = { x: x2, y, scale };
    avatar.setViewport(transform2);
    handles();
  }
  const refreshView = () => {
    syncView.forEach((f) => f());
    viewport();
  };
  for (const [key, label, min, max2] of [["zoom", "\u7F29\u653E", 0.5, 2.8], ["x", "\u6C34\u5E73\u4F4D\u7F6E", -0.75, 0.75], ["y", "\u5782\u76F4\u4F4D\u7F6E", -0.75, 0.75]]) syncView.push(slide("#framing", label, view, key, min, max2, 0.01, viewport));
  $("#center").onclick = () => {
    Object.assign(view, { x: 0, y: 0, zoom: 1 });
    refreshView();
  };
  new ResizeObserver(viewport).observe(stage);
  stage.addEventListener("wheel", (e) => {
    if (document.body.classList.contains("clean") || tab !== 3 || output2) return;
    e.preventDefault();
    view.zoom = bound(view.zoom * Math.exp(-e.deltaY * 1e-3), 0.5, 2.8);
    refreshView();
  }, { passive: false });
  function handles() {
    const show = state.editing && pkg && transform2;
    svg.toggleAttribute("hidden", !show);
    svg.replaceChildren();
    if (!show) return;
    const { scale, x: x2, y } = transform2;
    const draw = (tag, props) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
      svg.append(el);
    };
    const rig = drag?.draft || pkg.rig;
    const pos = ([a, b]) => [(a - x2) * scale, (b - y) * scale];
    function dot2(point2, id) {
      const [cx3, cy3] = pos(point2);
      draw("circle", { cx: cx3, cy: cy3, r: 5, fill: "#21684e", "data-node": id });
    }
    if (["roi", "opening"].includes(part.value)) {
      rig.eyes.forEach((eye, i2) => {
        const line2 = eye[part.value];
        draw("polygon", { points: line2.map((v) => pos(v).join(",")).join(" "), stroke: "#eb8135", fill: "none", "stroke-width": 2 });
        line2.forEach((point2, j) => dot2(point2, "eye," + i2 + "," + j));
      });
      return;
    }
    if (part.value === "cheeks") {
      rig.cheeks.forEach((point2, i2) => dot2(point2, "cheek," + i2));
      return;
    }
    if (part.value === "body") {
      [rig.body.chest, ...rig.body.shoulders].forEach((o, i2) => dot2([o.cx, o.cy], "body," + i2));
      return;
    }
    if (part.value === "mouth") {
      dot2([rig.mouth.cx, rig.mouth.cy], "mouth");
      return;
    }
    for (const [i2, s] of (rig.strands || []).entries()) {
      draw("polyline", { points: s.nodes.map((p) => pos(p).join(",")).join(" "), fill: "none", stroke: "#c4f691", "stroke-width": 2 });
      s.nodes.forEach((p, j) => {
        const [cx3, cy3] = pos(p);
        draw("circle", { cx: cx3, cy: cy3, r: 5, fill: "#20654a", "data-node": i2 + "," + j });
      });
    }
    const [cx2, cy2] = pos([rig.head.pivotX, rig.head.pivotY]);
    draw("circle", { cx: cx2, cy: cy2, r: 9, fill: "#e78930", "data-node": "head" });
  }
  $("#rigBox").ontoggle = () => {
    guide();
    if (state.editing) $("#rigBox").scrollIntoView({ block: "nearest" });
  };
  stage.addEventListener("pointerdown", (e) => {
    if (document.body.classList.contains("clean") || tab !== 3 || !pkg || busy || output2 || !["canvas", "svg", "circle", "polyline"].includes(e.target.localName)) return;
    const node = e.target.dataset.node;
    drag = { a: e.clientX, b: e.clientY, ...view, node, draft: node ? structuredClone(pkg.rig) : null };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (drag.node) {
      const r = $("canvas").getBoundingClientRect(), { scale, x: x2, y } = transform2, rig = drag.draft;
      const a = Math.round(bound(x2 + (e.clientX - r.left) / scale, 0, rig.image.width)), b = Math.round(bound(y + (e.clientY - r.top) / scale, 0, rig.image.height));
      const [type, i2, j] = drag.node.split(",");
      if (type === "eye") rig.eyes[i2][part.value][j] = [a, b];
      else if (type === "cheek") rig.cheeks[i2] = [a, b];
      else if (type === "body") Object.assign([rig.body.chest, ...rig.body.shoulders][i2], { cx: a, cy: b });
      else if (type === "mouth") {
        let dx = a - rig.mouth.cx, dy = b - rig.mouth.cy;
        for (const o of [rig.mouth, rig.mouth.area, rig.face.mouth]) {
          o.cx += dx;
          o.cy += dy;
        }
      } else if (drag.node === "head") Object.assign(rig.head, { pivotX: a, pivotY: b });
      else {
        const [i3, j2] = drag.node.split(",");
        rig.strands[i3].nodes[j2] = [a, b];
      }
      handles();
    } else {
      view.x = bound(drag.x + (e.clientX - drag.a) / stage.clientWidth, -0.75, 0.75);
      view.y = bound(drag.y + (e.clientY - drag.b) / stage.clientHeight, -0.75, 0.75);
      refreshView();
    }
  });
  stage.addEventListener("pointerup", () => {
    const next2 = drag?.draft;
    drag = null;
    if (next2) edit(next2);
  });
  stage.addEventListener("pointercancel", () => {
    drag = null;
    handles();
  });
  async function edit(next2, undo = false) {
    if (busy || !next2) return;
    busy = true;
    const prev = pkg.rig;
    try {
      await install(pkg, bytes, model, next2, true);
      needsBuild = JSON.stringify(original.eyes) !== JSON.stringify(next2.eyes);
      guide();
      if (!undo) {
        history.push(prev);
        if (history.length > 24) history.shift();
      } else history.pop();
      dirty = true;
    } catch (e) {
      console.warn(e);
      toast("\u7ED1\u5B9A\u8D85\u51FA\u53EF\u7528\u8303\u56F4\uFF0C\u5DF2\u4FDD\u7559\u4E0A\u4E00\u6B21\u8BBE\u7F6E\u3002");
    } finally {
      busy = false;
      refreshRig();
      handles();
    }
  }
  function refreshRig() {
    $("#undo").disabled = !history.length;
    $("#rigControls").replaceChildren();
    const draft = structuredClone(pkg.rig);
    for (const [part2, key, label, max2] of [["head", "shiftX", "\u5DE6\u53F3\u8F6C\u52A8", 180], ["head", "shiftY", "\u4FEF\u4EF0\u5E45\u5EA6", 180], ["head", "maxRoll", "\u5934\u90E8\u503E\u659C", 0.6], ["body", "maxRoll", "\u8EAB\u4F53\u503E\u659C", 0.3]]) {
      slide("#rigControls", label, draft[part2], key, 0, Math.max(max2, draft[part2][key]), max2 > 1 ? 1 : 0.01, null, max2 > 1 ? "px" : "");
      $("#rigControls").lastChild.querySelector("input").onchange = () => edit(draft);
    }
  }
  $("#undo").onclick = () => edit(history.at(-1), true);
  $("#resetRig").onclick = () => edit(structuredClone(original));
  state.start = async () => {
    try {
      await load(output2 ? "default" : read("current", "default"));
    } catch {
      await load("default");
      toast("\u4E0A\u6B21\u7684\u89D2\u8272\u65E0\u6CD5\u8BFB\u53D6\uFF0C\u5DF2\u6253\u5F00\u5185\u7F6E\u89D2\u8272\u3002");
    }
  };
  state.packet = () => ({ model, expression, overlays, light, view, sway });
  let retry = 0;
  state.receive = (msg) => {
    if (msg.model !== model) {
      if (!busy && Date.now() > retry) load(msg.model).catch(() => {
        retry = Date.now() + 4e3;
      });
      return;
    }
    const key = JSON.stringify([msg.expression, msg.overlays, msg.light, msg.view, msg.sway]);
    if (key === latest) return;
    latest = key;
    if (avatar.expressions.some((e) => e.id === msg.expression)) selectFace(msg.expression);
    avatar.setOverlays(msg.overlays || []);
    avatar.setSwayGain(msg.sway ?? 1);
    if (parseLighting(msg.light)) avatar.setLighting(msg.light);
    if (msg.view) {
      Object.assign(view, msg.view);
      view.sceneZoom = clampSceneZoom(view.sceneZoom);
      view.padScale = clampPadScale(view.padScale);
      syncSceneZoom();
      syncPadScale();
      viewport();
    }
  };
  return state;
}

// src/live/face-tracker.ts
function createTrackingWorker(url = "/mediapipe/tracking-worker.js") {
  return new Worker(url);
}

// src/live/body-tracking.ts
var clamp6 = (value, min, max2) => Math.max(min, Math.min(max2, Number.isFinite(value) ? value : min));
var usable = (p, threshold) => p && [p.x, p.y, p.visibility, p.presence ?? 1].every(Number.isFinite) && p.visibility >= threshold && (p.presence ?? 1) >= 0.5;
var BODY_DEAD_ZONE = Object.freeze({ shift: 0.04, roll: 2, hips: 0.04 });
var smooth3 = (a, b, value) => {
  const t = clamp6((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function softDeadZone(value, threshold) {
  if (!Number.isFinite(value)) return 0;
  const excess = Math.max(0, Math.abs(value) - threshold);
  return excess === 0 ? 0 : Math.sign(value) * excess * smooth3(0, threshold, excess);
}
function readHips(body) {
  if (!body || !Number.isFinite(body.aspect) || body.aspect <= 0 || body.hips?.length !== 2 || !body.hips.every((p) => usable(p, 0.65))) return void 0;
  return (body.hips[0].x + body.hips[1].x) / 2 * body.aspect;
}
function readBody(body) {
  if (!body || !Number.isFinite(body.aspect) || body.aspect <= 0 || body.shoulders?.length !== 2 || !body.shoulders?.every((p) => usable(p, 0.55))) return null;
  const [a, b] = [...body.shoulders].sort((a2, b3) => a2.x - b3.x), dx = (b.x - a.x) * body.aspect, dy = b.y - a.y;
  const width = Math.hypot(dx, dy);
  if (width < 0.03) return null;
  return {
    shoulderX: (a.x + b.x) / 2 * body.aspect,
    width,
    roll: Math.atan2(dy, dx) * 180 / Math.PI,
    ...readHips(body) !== void 0 ? { hipX: readHips(body) } : {}
  };
}
function mapBody(body, neutral, options) {
  const gain = clamp6(options.sensitivity, 0.25, 2) * (options.mirror ? -1 : 1);
  const shoulders = (body.shoulderX - neutral.shoulderX) / neutral.width;
  const hips = body.hipX !== void 0 && neutral.hipX !== void 0 ? (body.hipX - neutral.hipX) / neutral.width : 0;
  return { bodyAngleX: clamp6(softDeadZone(shoulders, BODY_DEAD_ZONE.shift) * gain * 20, -10, 10), bodyAngleZ: clamp6(softDeadZone(neutral.roll - body.roll, BODY_DEAD_ZONE.roll) * gain, -10, 10), weightShift: clamp6(softDeadZone(hips, BODY_DEAD_ZONE.hips) * gain * 1.4, -1, 1) };
}
var BodyPose = class {
  body = null;
  neutral = null;
  seen = -Infinity;
  weight = 0;
  hipX;
  hipSeen = -Infinity;
  hipWeight = 0;
  trusted = { shift: 0, roll: 0 };
  params = { bodyAngleX: 0, bodyAngleZ: 0, weightShift: 0 };
  update(result, now) {
    this.body = readBody(result);
    this.seen = this.body ? now : -Infinity;
    if (!this.neutral && this.body) this.neutral = { ...this.body };
    const hipX = readHips(result);
    if (hipX !== void 0 && this.neutral) {
      this.neutral.hipX ??= hipX;
      this.hipX = hipX;
      this.hipSeen = now;
    }
  }
  calibrate(now) {
    if (!this.body || now - this.seen > 500) return false;
    this.neutral = { ...this.body };
    this.trusted = { shift: 0, roll: 0 };
    this.params = { bodyAngleX: 0, bodyAngleZ: 0, weightShift: 0 };
    return true;
  }
  reset() {
    this.body = null;
    this.neutral = null;
    this.seen = -Infinity;
    this.hipX = void 0;
    this.hipSeen = -Infinity;
    this.trusted = { shift: 0, roll: 0 };
  }
  sample(now, dt, options, armActivity = 0) {
    const shouldersActive = !!options.bodyTracking && !!this.body && !!this.neutral && now - this.seen <= 500;
    const alpha = 1 - Math.exp(-Math.max(0, dt) / 0.2);
    const hipsActive = !!options.bodyTracking && !!this.neutral && this.neutral.hipX !== void 0 && this.hipX !== void 0 && now - this.hipSeen <= 500;
    this.weight += ((shouldersActive ? 1 : 0) - this.weight) * alpha;
    this.hipWeight += ((hipsActive ? 1 : 0) - this.hipWeight) * alpha;
    if (!shouldersActive && this.weight < 5e-3) this.weight = 0;
    if (!hipsActive && this.hipWeight < 5e-3) this.hipWeight = 0;
    const tau = clamp6(options.smoothing, 0, 1) * 0.25;
    const a = tau <= 0 ? 1 : 1 - Math.exp(-Math.max(0, dt) / tau);
    if (shouldersActive) {
      const body = this.body, neutral = this.neutral;
      const shift = (body.shoulderX - neutral.shoulderX) / neutral.width, roll = body.roll - neutral.roll;
      const activity = clamp6(armActivity, 0, 1);
      if (!activity) this.trusted = { shift, roll };
      const hipShift = body.hipX !== void 0 && neutral.hipX !== void 0 ? (body.hipX - neutral.hipX) / neutral.width : 0;
      const corroboration = shift * hipShift > 0 ? smooth3(0.04, 0.1, Math.abs(hipShift)) * (1 - smooth3(0.04, 0.12, Math.abs(shift - hipShift))) : 0;
      const xHold = activity * (1 - corroboration);
      const guarded = {
        ...body,
        shoulderX: neutral.shoulderX + (shift + (this.trusted.shift - shift) * xHold) * neutral.width,
        roll: neutral.roll + roll + (this.trusted.roll - roll) * activity
      };
      const target = mapBody(guarded, neutral, options);
      for (const key of ["bodyAngleX", "bodyAngleZ"]) this.params[key] += (target[key] - this.params[key]) * a;
    }
    if (hipsActive) {
      const neutral = this.neutral, gain = clamp6(options.sensitivity, 0.25, 2) * (options.mirror ? -1 : 1);
      const shift = (this.hipX - neutral.hipX) / neutral.width;
      const target = clamp6(softDeadZone(shift, BODY_DEAD_ZONE.hips) * gain * 1.4, -1, 1);
      this.params.weightShift += (target - this.params.weightShift) * a;
    }
    return { active: shouldersActive || hipsActive, weight: this.weight, hipWeight: this.hipWeight, params: { ...this.params } };
  }
};
function readArm(body, side, roll = readBody(body)?.roll ?? 0) {
  if (!body || !Number.isFinite(body.aspect) || body.aspect <= 0) return null;
  const shoulder = body.shoulders?.[side], elbow = body.elbows?.[side], wrist = body.wrists?.[side];
  if (!shoulder || !elbow || !usable(shoulder, 0.55) || !usable(elbow, 0.55)) return null;
  const ux = (elbow.x - shoulder.x) * body.aspect, uy = elbow.y - shoulder.y;
  const length = Math.hypot(ux, uy);
  if (length < 0.02) return null;
  const upper = Math.atan2(ux, uy) * 180 / Math.PI + roll;
  if (!wrist || !usable(wrist, 0.55)) return { upper };
  const vx = (wrist.x - elbow.x) * body.aspect, vy = wrist.y - elbow.y, forearm = Math.hypot(vx, vy);
  if (forearm < 0.02) return { upper };
  return { upper, bend: Math.acos(clamp6((ux * vx + uy * vy) / (length * forearm), -1, 1)) * 180 / Math.PI };
}
var channel = () => ({ value: 0, neutral: null, seen: -Infinity, weight: 0, param: 0 });
var angleDelta = (value, neutral) => (value - neutral + 540) % 360 - 180;
var ArmPose = class {
  sides = [[channel(), channel()], [channel(), channel()]];
  roll = 0;
  update(body, now) {
    this.roll = readBody(body)?.roll ?? this.roll;
    this.sides.forEach((channels, side) => {
      const angles = readArm(body, side, this.roll);
      for (const [i2, value] of [angles?.upper, angles?.bend].entries()) {
        if (value === void 0) continue;
        const c = channels[i2];
        c.value = value;
        c.seen = now;
        if (c.neutral === null) c.neutral = value;
      }
    });
  }
  calibrate(now) {
    let available = false;
    for (const channels of this.sides) for (const c of channels) {
      const visible = now - c.seen <= 500;
      c.neutral = visible ? c.value : null;
      c.param = 0;
      if (!visible) c.weight = 0;
      available ||= visible;
    }
    return available;
  }
  reset() {
    this.sides = [[channel(), channel()], [channel(), channel()]];
    this.roll = 0;
  }
  activity(now) {
    let activity = 0;
    for (const channels of this.sides) for (const [i2, c] of channels.entries()) {
      if (c.neutral === null) continue;
      const confidence = Math.exp(-Math.max(0, now - c.seen - 500) / 200);
      const delta = Math.abs(i2 === 0 ? angleDelta(c.value, c.neutral) : c.value - c.neutral);
      activity = Math.max(activity, confidence * (i2 === 0 ? smooth3(10, 30, delta) : smooth3(15, 45, delta)));
    }
    return activity;
  }
  sample(now, dt, options) {
    const params = {}, weights = {};
    let active = false;
    const fade = 1 - Math.exp(-Math.max(0, dt) / 0.2);
    const tau = clamp6(options.smoothing, 0, 1) * 0.25;
    const smooth4 = tau <= 0 ? 1 : 1 - Math.exp(-Math.max(0, dt) / tau);
    const gain = clamp6(options.sensitivity, 0.25, 2);
    for (const [side, channels] of this.sides.entries()) {
      const imageSide = (options.mirror ? side === 0 : side === 1) ? "L" : "R";
      for (const [i2, c] of channels.entries()) {
        const visible = !!options.bodyTracking && !!options.armsTracking && c.neutral !== null && now - c.seen <= 500;
        active ||= visible;
        c.weight += ((visible ? 1 : 0) - c.weight) * fade;
        if (!visible && c.weight < 5e-3) c.weight = 0;
        if (visible) {
          const target = i2 === 0 ? clamp6(angleDelta(c.value, c.neutral) * (side === 0 ? 1 : -1) * gain / 45, -1, 1) : clamp6((c.value - c.neutral) * gain / 150, 0, 0.75);
          c.param += (target - c.param) * smooth4;
        }
        if (c.weight > 0) {
          const key = `${i2 === 0 ? "armSwing" : "elbowBend"}${imageSide}`;
          params[key] = c.param;
          weights[key] = c.weight;
        }
      }
    }
    return { active, params, weights };
  }
};

// src/live/tracking.ts
var clamp7 = (value, min = 0, max2 = 1) => Math.max(min, Math.min(max2, Number.isFinite(value) ? value : min));
var faceNeutral = {
  angleX: 0,
  angleY: 0,
  angleZ: 0,
  bodyAngleX: 0,
  bodyAngleZ: 0,
  eyeLOpen: 1,
  eyeROpen: 1,
  gazeX: 0,
  gazeY: 0,
  mouthOpen: 0,
  mouthForm: 0,
  browY: 0,
  eyeSmile: 0,
  eyeSmileL: 0
};
function readFace(result) {
  const matrix = result.facialTransformationMatrixes[0]?.data;
  if (!result.faceLandmarks.length || !matrix || matrix.length !== 16 || !matrix.every(Number.isFinite)) return null;
  const m = [...matrix];
  for (const offset of [0, 4, 8]) {
    const length = Math.hypot(m[offset], m[offset + 1], m[offset + 2]);
    if (length < 1e-6) return null;
    for (let i2 = 0; i2 < 3; i2++) m[offset + i2] /= length;
  }
  const degrees = 180 / Math.PI;
  return {
    yaw: Math.atan2(m[8], m[10]) * degrees,
    pitch: Math.asin(clamp7(-m[9], -1, 1)) * degrees,
    roll: Math.atan2(m[1], m[5]) * degrees,
    shapes: Object.fromEntries((result.faceBlendshapes[0]?.categories ?? []).map((shape) => [shape.categoryName, clamp7(shape.score)]))
  };
}
var angleDelta2 = (value, neutral) => (value - neutral + 540) % 360 - 180;
function mapFace(face, neutral, options) {
  const s = (key) => face.shapes[key] ?? 0;
  const n = (key) => neutral?.shapes[key] ?? 0;
  const d = (key) => s(key) - n(key);
  const mean = (a, b) => (d(a) + d(b)) / 2;
  const mirror = options.mirror ? -1 : 1, gain = clamp7(options.sensitivity, 0.25, 2);
  const x2 = clamp7(angleDelta2(face.yaw, neutral?.yaw ?? 0) * gain * mirror, -30, 30);
  const y = clamp7(-angleDelta2(face.pitch, neutral?.pitch ?? 0) * gain, -30, 30);
  const z = clamp7(angleDelta2(face.roll, neutral?.roll ?? 0) * gain * mirror, -30, 30);
  const open = (side) => {
    const blink = s(`eyeBlink${side}`);
    return blink >= 0.85 ? 0 : clamp7((1 - blink) / Math.max(0.2, 1 - n(`eyeBlink${side}`)), 0, 1.25);
  };
  const smile = clamp7((mean("mouthSmileLeft", "mouthSmileRight") + mean("cheekSquintLeft", "cheekSquintRight")) * 0.3);
  return {
    angleX: x2,
    angleY: y,
    angleZ: z,
    bodyAngleX: x2 * 0.2,
    bodyAngleZ: z * 0.2,
    eyeLOpen: open(options.mirror ? "Right" : "Left"),
    eyeROpen: open(options.mirror ? "Left" : "Right"),
    gazeX: clamp7((d("eyeLookOutRight") - d("eyeLookInRight") + d("eyeLookInLeft") - d("eyeLookOutLeft")) * mirror, -1, 1),
    gazeY: clamp7(mean("eyeLookUpLeft", "eyeLookUpRight") - mean("eyeLookDownLeft", "eyeLookDownRight"), -1, 1),
    mouthOpen: clamp7((d("jawOpen") - Math.max(0, d("mouthClose"))) * gain / Math.max(0.2, 1 - n("jawOpen"))),
    mouthForm: clamp7((d("mouthPucker") + d("mouthFunnel") - mean("mouthSmileLeft", "mouthSmileRight") - mean("mouthStretchLeft", "mouthStretchRight")) * gain, -1, 1),
    browY: clamp7((d("browInnerUp") + mean("browOuterUpLeft", "browOuterUpRight") - mean("browDownLeft", "browDownRight")) * gain, -1, 1),
    eyeSmile: smile,
    eyeSmileL: smile
  };
}
function smoothParameters(current, target, dt, smoothing) {
  const tau = clamp7(smoothing) * 0.25;
  const alpha = tau === 0 ? 1 : 1 - Math.exp(-Math.max(0, dt) / tau);
  return Object.fromEntries(Object.entries(target).map(([key, value]) => [key, (current[key] ?? value) + (value - (current[key] ?? value)) * alpha]));
}
var FacePose = class {
  body = new BodyPose();
  arms = new ArmPose();
  bodyEnabled = false;
  face = null;
  neutral = null;
  seen = -Infinity;
  params = { ...faceNeutral };
  weight = 0;
  update(result, now) {
    if (result.body !== void 0) {
      this.body.update(result.body, now);
      this.arms.update(result.body, now);
    }
    const face = readFace(result);
    if (face) {
      this.face = face;
      this.seen = now;
    }
  }
  calibrate(now) {
    const body = this.bodyEnabled && this.body.calibrate(now);
    const arms = this.bodyEnabled && this.arms.calibrate(now);
    if (!this.face || now - this.seen > 500) return body || arms;
    this.neutral = structuredClone(this.face);
    this.params = { ...faceNeutral };
    return true;
  }
  reset() {
    this.body.reset();
    this.arms.reset();
    this.face = null;
    this.neutral = null;
    this.seen = -Infinity;
  }
  sample(now, dt, options) {
    this.bodyEnabled = !!options.bodyTracking;
    const body = this.body.sample(now, dt, options, this.arms.activity(now));
    const arms = this.arms.sample(now, dt, options);
    const tracking = !!this.face && now - this.seen <= 500;
    const target = tracking ? mapFace(this.face, this.neutral, options) : faceNeutral;
    this.params = smoothParameters(this.params, target, dt, tracking ? options.smoothing : 0.7);
    if (tracking) {
      for (const eye of ["eyeLOpen", "eyeROpen"]) if (target[eye] === 0) this.params[eye] = 0;
    }
    this.weight = tracking || body.active || arms.active ? 1 : this.weight * Math.exp(-dt / 0.2);
    if (this.weight < 5e-3) this.weight = 0;
    const params = { ...this.params };
    if (body.weight > 0) {
      for (const key of ["bodyAngleX", "bodyAngleZ"]) params[key] += (body.params[key] - params[key]) * body.weight;
    }
    if (body.hipWeight > 0) params.weightShift = body.params.weightShift;
    Object.assign(params, arms.params);
    const weight = body.active || arms.active ? 1 : this.weight;
    const armWeights = Object.fromEntries(Object.entries(arms.weights).map(([key, value]) => [key, weight > 0 ? clamp7(value / weight) : 0]));
    return {
      tracking: tracking || body.active || arms.active,
      params,
      weight,
      parameterWeights: { ...body.hipWeight > 0 ? { weightShift: weight > 0 ? clamp7(body.hipWeight / weight) : 0 } : {}, ...armWeights }
    };
  }
};
var parameterRanges = new Map(PARAMS.map((param) => [param.id, [param.min, param.max]]));
parameterRanges.set("eyeSmileL", [0, 1]);

// src/live/media.ts
var CameraCapture = class {
  constructor(video, onResult, onState, workerUrl) {
    this.video = video;
    this.onResult = onResult;
    this.onState = onState;
    this.workerUrl = workerUrl;
  }
  video;
  onResult;
  onState;
  workerUrl;
  bodyTracking = false;
  setBodyTracking(enabled) {
    this.bodyTracking = enabled;
    this.worker?.postMessage({ type: "body", enabled });
  }
  generation = 0;
  stream;
  worker;
  reader;
  pendingFrame;
  videoCallback = 0;
  busy = false;
  lastVideo = -1;
  lastCallback = -Infinity;
  started = Infinity;
  results = [];
  timing = { frames: 0, totalMs: 0, maxMs: 0, delegate: "", source: "" };
  stop() {
    this.generation++;
    if (this.videoCallback) this.video.cancelVideoFrameCallback?.(this.videoCallback);
    this.videoCallback = 0;
    void this.reader?.cancel().catch(() => void 0);
    this.reader = void 0;
    this.pendingFrame?.close();
    this.pendingFrame = void 0;
    this.worker?.terminate();
    this.worker = void 0;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = void 0;
    this.video.srcObject = null;
    this.busy = false;
    this.started = Infinity;
    this.results = [];
    this.onState("stopped");
  }
  backgroundStatus(hidden, now) {
    this.results = this.results.filter((time) => now - time < 2e3);
    if (!hidden || now - this.started < 2e3) return null;
    if (!this.results.length || now - this.results[this.results.length - 1] > 1e3) return "backgroundStopped";
    return this.results.length / 2 < 15 ? "backgroundSlow" : null;
  }
  async start(deviceId) {
    this.stop();
    const generation = this.generation;
    this.onState("starting");
    let loadingModel = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera unavailable");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60, max: 60 }, ...deviceId ? { deviceId: { exact: deviceId } } : {} } });
      if (generation !== this.generation) {
        stream.getTracks().forEach((track2) => track2.stop());
        return;
      }
      this.stream = stream;
      this.video.srcObject = stream;
      const track = stream.getVideoTracks()[0];
      if (!track) throw new Error("Camera unavailable");
      track.addEventListener("ended", () => {
        if (this.stream === stream) {
          this.stop();
          this.onState("cameraUnavailable");
        }
      }, { once: true });
      void this.video.play().catch(() => void 0);
      loadingModel = true;
      const worker = createTrackingWorker(this.workerUrl);
      this.worker = worker;
      const fail = () => {
        if (generation === this.generation) {
          this.stop();
          this.onState("modelError");
        }
      };
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        if (generation !== this.generation) return;
        if (data.type === "ready") {
          this.timing.delegate = data.delegate;
          this.started = performance.now();
          this.onState("running");
          this.startFrames(track, generation);
        } else if (data.type === "delegate") this.timing.delegate = data.delegate;
        else if (data.type === "result") {
          const now = performance.now();
          this.results.push(now);
          this.results = this.results.filter((time) => now - time < 2e3);
          this.timing.frames++;
          this.timing.totalMs += data.elapsed;
          this.timing.maxMs = Math.max(this.timing.maxMs, data.elapsed);
          this.onResult(data.result, now);
        } else if (data.type === "consumed") {
          this.busy = false;
          if (this.pendingFrame) {
            const frame2 = this.pendingFrame;
            this.pendingFrame = void 0;
            this.sendFrame(frame2);
          }
        } else if (data.type === "tick" && !this.reader && performance.now() - this.lastCallback > 100) void this.sendBitmap(generation);
        else if (data.type === "error") fail();
      };
      worker.postMessage({ type: "init", ...this.bodyTracking ? { bodyTracking: true } : {} });
    } catch (error) {
      if (generation !== this.generation) return;
      this.stop();
      this.onState(loadingModel ? "modelError" : error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name) ? "cameraBlocked" : "cameraUnavailable");
    }
  }
  startFrames(track, generation) {
    this.lastVideo = -1;
    this.lastCallback = -Infinity;
    const Processor = globalThis.MediaStreamTrackProcessor;
    if (Processor) {
      try {
        this.reader = new Processor({ track, maxBufferSize: 1 }).readable.getReader();
        this.timing.source = "track-processor";
        void this.readFrames(this.reader, generation);
        return;
      } catch {
      }
    }
    this.startVideoCallbacks(generation);
  }
  async readFrames(reader, generation) {
    try {
      while (generation === this.generation) {
        const { value, done } = await reader.read();
        if (done) break;
        if (generation !== this.generation) {
          value.close();
          continue;
        }
        if (this.busy) {
          this.pendingFrame?.close();
          this.pendingFrame = value;
          continue;
        }
        this.sendFrame(value);
      }
    } catch {
    } finally {
      reader.releaseLock();
      if (generation === this.generation) {
        this.reader = void 0;
        this.startVideoCallbacks(generation);
      }
    }
  }
  startVideoCallbacks(generation) {
    if (generation !== this.generation) return;
    this.timing.source = typeof this.video.requestVideoFrameCallback === "function" ? "video-frame-callback" : "worker-timer";
    if (typeof this.video.requestVideoFrameCallback !== "function") return;
    const frame2 = () => {
      if (generation !== this.generation) return;
      this.lastCallback = performance.now();
      void this.sendBitmap(generation);
      this.videoCallback = this.video.requestVideoFrameCallback(frame2);
    };
    this.videoCallback = this.video.requestVideoFrameCallback(frame2);
  }
  sendFrame(frame2) {
    this.busy = true;
    try {
      this.worker.postMessage({ type: "frame", frame: frame2, timestamp: "timestamp" in frame2 ? frame2.timestamp / 1e3 : this.video.currentTime * 1e3 }, [frame2]);
    } catch {
      frame2.close();
      this.busy = false;
      this.stop();
      this.onState("modelError");
    }
  }
  async sendBitmap(generation) {
    if (this.busy || this.video.readyState < 2 || this.video.currentTime === this.lastVideo) return;
    this.busy = true;
    this.lastVideo = this.video.currentTime;
    try {
      const bitmap = await createImageBitmap(this.video);
      if (generation !== this.generation) {
        bitmap.close();
        return;
      }
      this.sendFrame(bitmap);
    } catch {
      if (generation === this.generation) this.busy = false;
    }
  }
};
var MicrophoneCapture = class {
  constructor(onState) {
    this.onState = onState;
  }
  onState;
  generation = 0;
  stream;
  context;
  analyser;
  samples = new Float32Array(2048);
  recent = this.samples.subarray(1024);
  detector = createVowelDetector();
  speakingUntil = -Infinity;
  stop() {
    this.generation++;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = void 0;
    void this.context?.close().catch(() => void 0);
    this.context = void 0;
    this.analyser = void 0;
    this.speakingUntil = -Infinity;
    this.detector.reset();
    this.onState("micOff");
  }
  async start(deviceId) {
    this.stop();
    const generation = this.generation;
    this.onState("micStarting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: { echoCancellation: true, noiseSuppression: true, ...deviceId ? { deviceId: { exact: deviceId } } : {} } });
      if (generation !== this.generation) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      stream.getAudioTracks()[0]?.addEventListener("ended", () => {
        if (this.stream === stream) {
          this.stop();
          this.onState("micUnavailable");
        }
      }, { once: true });
      const context = new AudioContext();
      this.context = context;
      await context.resume();
      if (generation !== this.generation) return;
      this.analyser = context.createAnalyser();
      this.analyser.fftSize = this.samples.length;
      context.createMediaStreamSource(stream).connect(this.analyser);
      this.onState("micOn");
    } catch (error) {
      if (generation !== this.generation) return;
      this.stop();
      this.onState(error instanceof DOMException && error.name === "NotAllowedError" ? "micBlocked" : "micUnavailable");
    }
  }
  sample(gain, now, detectVowels = true) {
    if (!this.analyser || !this.context) return { level: 0, speaking: false, vowel: null, confidence: 0 };
    this.analyser.getFloatTimeDomainData(this.samples);
    const level = audioLevel(this.recent, gain);
    if (level >= (now < this.speakingUntil ? 0.035 : 0.075)) this.speakingUntil = now + 180;
    const analysis = detectVowels && level > 0.025 ? this.detector.analyze(this.samples, this.context.sampleRate) : null;
    return { level, speaking: now < this.speakingUntil, vowel: analysis?.vowel ?? null, confidence: analysis?.confidence ?? 0 };
  }
};

// work/lite/app.js
var $2 = (s) => document.querySelector(s);
var stage2 = $2("#stage");
var cam = $2("#cam");
var mic = $2("#mic");
var cal = $2("#cal");
var help = $2("#help");
var status = $2("#status");
var meter = $2("#meter b");
var fps = $2("#fps");
var output = new URLSearchParams(location.search).has("obs");
var pose = new FacePose();
var pressed = (b, v) => b.setAttribute("aria-pressed", !!v);
if (output) document.body.className = "stream";
var ws;
var count = 0;
var lastPacket = 0;
var remote = null;
var stopped = false;
function connect() {
  ws = new WebSocket("ws://" + location.host + (output ? "/view" : "/control"));
  ws.onmessage = (e) => {
    if (output) {
      remote = JSON.parse(e.data);
      lastPacket = performance.now();
    } else {
      count = Number(e.data);
      $2("#relay").textContent = count ? "\u5DF2\u8FDE\u63A5\u8F93\u51FA\u7A97\u53E3 \xD7 " + count : "\u672C\u5730\u9884\u89C8";
    }
  };
  ws.onclose = () => {
    count = 0;
    if (!stopped) setTimeout(connect, 1800);
  };
}
connect();
var quality = 2;
var limit = 60;
var camState = "stopped";
var micState = "micOff";
var frameCount = 0;
var analyses = 0;
var noticeUntil = 0;
var calibrated = false;
function note(msg, duration = 4e3) {
  help.textContent = msg;
  noticeUntil = performance.now() + duration;
}
function qualityAt(i2) {
  quality = i2;
  globalThis.cap = [720, 1080, 0][i2];
  $2("#spec").textContent = "\u8C03\u6574\u4E2D";
  Array.from($2("#quality").children).forEach((b, j) => pressed(b, i2 === j));
}
Array.from($2("#quality").children).forEach((b, i2) => b.onclick = () => qualityAt(i2));
qualityAt(2);
function setRate(target) {
  limit = target;
  Array.from($2("#rate").children).forEach((b, i2) => pressed(b, limit === 30 * (i2 + 1)));
}
Array.from($2("#rate").children).forEach((b, i2) => b.onclick = () => setRate(30 * (i2 + 1)));
setRate(60);
for (const [name, color] of Object.entries({ "\u96FE\u84DD": "#dce8fb", "\u8584\u8377": "#d7eddb", "\u767D\u8272": "#fff", "\u6DF1\u7070": "#282c33", "\u7EFF\u5E55": "#00ff00", "\u900F\u660E": "transparent" })) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", name);
  b.title = name;
  b.style.background = color;
  if (name === "\u900F\u660E") b.className = "check";
  $2("#colors").append(b);
  b.onclick = () => {
    for (const btn of $2("#colors").children) pressed(btn, btn === b);
    stage2.style.background = color;
    stage2.classList.toggle("check", name === "\u900F\u660E" && !output);
    $2("#label").textContent = name;
  };
  if (name === "\u96FE\u84DD" && !output) b.click();
}
$2("#full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : stage2.requestFullscreen();
onkeydown = (e) => {
  if (e.target.matches("input,select,textarea") || e.repeat || e.ctrlKey || e.metaKey || output) return;
  if ($2("#scene").getAttribute("aria-pressed") === "true") return;
  if (e.code === "KeyF") $2("#full").click();
  if (e.code === "KeyC") cal.click();
};
$2("#obs").onclick = async () => {
  const link = location.origin + "/?obs";
  try {
    await navigator.clipboard.writeText(link);
    note("\u94FE\u63A5\u5DF2\u590D\u5236\u3002\u8BF7\u5728 OBS \u6DFB\u52A0\u6D4F\u89C8\u5668\u6E90\u5E76\u7C98\u8D34\uFF0C\u4F7F\u7528\u65F6\u4FDD\u6301\u6B64\u9875\u6253\u5F00\u3002", 8e3);
  } catch {
    prompt("OBS \u6D4F\u89C8\u5668\u6E90", link);
  }
};
var deviceStore = (key, value) => {
  try {
    localStorage.setItem("xingjing:" + key, JSON.stringify(value ?? ""));
  } catch {
  }
};
var deviceRead = (key) => {
  try {
    return JSON.parse(localStorage.getItem("xingjing:" + key)) ?? "";
  } catch {
    return "";
  }
};
var preferredCameraName = "HIK 2K Camera";
var preferredMicrophone = /HECATE|headset|headphone|earphone|耳机/i;
function deviceChoice(el, saved, kind) {
  const options = Array.from(el.options).filter((o) => o.value && o.value !== "default");
  if (saved && options.some((o) => o.value === saved)) return saved;
  const preferred = kind === "videoinput" ? options.find((o) => o.textContent.includes(preferredCameraName)) : options.find((o) => preferredMicrophone.test(o.textContent));
  return (preferred || options[0])?.value || "";
}
var deviceJob = 0;
var deviceTimer = 0;
var deviceDelay = 600;
async function devices() {
  if (output) return;
  const job = ++deviceJob, media = navigator.mediaDevices;
  clearTimeout(deviceTimer);
  const probing = media?.enumerateDevices?.();
  const list = await Promise.race([probing ? probing.catch(() => null) : Promise.resolve(null), new Promise((r) => setTimeout(() => r(null), 1200))]);
  if (job !== deviceJob) return;
  if (!Array.isArray(list)) {
    deviceDelay = Math.min(3e3, Math.round(deviceDelay * 1.5));
    clearTimeout(deviceTimer);
    deviceTimer = setTimeout(devices, deviceDelay);
    return;
  }
  deviceDelay = 600;
  for (const [sel, kind] of [["#device", "videoinput"], ["#audio", "audioinput"]]) {
    const el = $2(sel), v = el.value;
    const found = list.filter((d) => d.kind === kind && d.deviceId && d.deviceId !== "default");
    if (!found.length) continue;
    el.length = 0;
    for (const d of found) el.add(new Option(d.label || "\u8BBE\u5907 " + el.length, d.deviceId));
    const saved = kind === "videoinput" ? deviceRead("camera") : deviceRead("audio");
    const keep = v && Array.from(el.options).some((o) => o.value === v);
    el.value = keep ? v : deviceChoice(el, saved, kind);
  }
}
$2("#device").addEventListener("change", (e) => deviceStore("camera", e.target.value || null));
$2("#audio").addEventListener("change", (e) => deviceStore("audio", e.target.value || null));
var problems = { cameraBlocked: "\u65E0\u6CD5\u8BBF\u95EE\u6444\u50CF\u5934\uFF0C\u8BF7\u5728\u7CFB\u7EDF\u9690\u79C1\u8BBE\u7F6E\u4E2D\u5141\u8BB8\u661F\u955C\u8BBF\u95EE\u6444\u50CF\u5934\u540E\u91CD\u8BD5\u3002", cameraUnavailable: "\u6444\u50CF\u5934\u65E0\u6CD5\u542F\u52A8\uFF0C\u8BF7\u68C0\u67E5\u8BBE\u5907\u6216\u5207\u6362\u6444\u50CF\u5934\u3002", modelError: "\u9762\u6355\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u91CD\u542F\u661F\u955C\u3002", micBlocked: "\u65E0\u6CD5\u8BBF\u95EE\u9EA6\u514B\u98CE\uFF0C\u8BF7\u5728\u7CFB\u7EDF\u9690\u79C1\u8BBE\u7F6E\u4E2D\u5141\u8BB8\u661F\u955C\u8BBF\u95EE\u9EA6\u514B\u98CE\u540E\u91CD\u8BD5\u3002", micUnavailable: "\u9EA6\u514B\u98CE\u672A\u8FDE\u63A5\u6216\u65E0\u6CD5\u4F7F\u7528\uFF0C\u8BF7\u68C0\u67E5\u8F93\u5165\u8BBE\u5907\u3002" };
var camera = new CameraCapture($2("video"), (r, now) => {
  pose.update(r, now);
  analyses++;
}, (s) => {
  camState = s;
  pressed(cam, s === "starting" || s === "running");
  if (s !== "running") {
    pose.reset();
    calibrated = false;
    cal.disabled = true;
  } else devices();
  if (problems[s]) note(problems[s], 9e3);
}, "/worker.js");
var voice = new MicrophoneCapture((s) => {
  micState = s;
  $2("#gainrow").hidden = s !== "micOn";
  pressed(mic, s === "micStarting" || s === "micOn");
  if (s === "micOn") devices();
  if (problems[s]) note(problems[s], 9e3);
});
cam.onclick = () => {
  noticeUntil = 0;
  if (["starting", "running"].includes(camState)) camera.stop();
  else camera.start($2("#device").value);
};
mic.onclick = () => {
  noticeUntil = 0;
  if (["micStarting", "micOn"].includes(micState)) voice.stop();
  else voice.start($2("#audio").value);
};
$2("#device").onchange = (e) => {
  if (camState === "running") camera.start(e.target.value);
};
$2("#audio").onchange = (e) => {
  if (micState === "micOn") voice.start(e.target.value);
};
cal.onclick = () => {
  calibrated = pose.calibrate(performance.now());
  note(calibrated ? "\u5DF2\u6821\u51C6\u3002\u73B0\u5728\u53EF\u4EE5\u81EA\u7136\u8BF4\u8BDD\u3001\u7728\u773C\u548C\u8F6C\u5934\u3002" : "\u8BF7\u6B63\u89C6\u955C\u5934\u540E\u518D\u8BD5\u3002");
};
if (!output) {
  devices();
  navigator.mediaDevices?.addEventListener("devicechange", devices);
}
var av;
var last = 0;
var next = 0;
var statsAt = 0;
var prevStatus = "";
var lastUI = 0;
var ui = studio(output, camera, (v) => av = v);
var pad = keyboardScene(output, ui);
function update(now, paint = true) {
  if (!av || now < next - 1) return;
  const dt = Math.min(0.08, Math.max(1e-3, (now - last) / 1e3));
  last = now;
  const interval = 1e3 / limit;
  next = next && now - next < interval ? next + interval : now + interval;
  if (output) {
    if (remote && now - lastPacket < 750) {
      ui.receive(remote);
      if (quality !== remote.q) qualityAt(remote.q);
      if (remote.rate && limit !== remote.rate) setRate(remote.rate);
      av.setAutoIdle(false);
      av.setAutoMotion(false);
      av.setParameters(remote.p, 1);
    } else {
      av.setParameters({}, 0);
      av.setAutoIdle(true);
      av.setAutoMotion(true);
    }
  } else {
    const r = pose.sample(now, dt, ui.options);
    const custom = ui.preview();
    const usingMic = !custom && micState === "micOn" && !ui.testing, v = usingMic ? voice.sample(+$2("#gain").value, now, ui.vowels) : null;
    av.setAutoIdle(ui.auto && !r.tracking && !ui.editing);
    av.setAutoMotion(ui.auto && !r.tracking && !usingMic && !ui.editing);
    if (usingMic) r.params.mouthOpen = 0;
    if (custom) av.setParameters(custom, 1);
    else av.setParameters(r.params, ui.manual || ui.editing ? 0 : r.weight, r.parameterWeights);
    av.setSpeaking(!!v?.speaking);
    av.setVoiceLevel(v?.level || 0);
    if (v?.vowel) av.setVoiceVowel(v.vowel, v.confidence);
    else if (!usingMic) av.setVoiceVowel(null);
    if (now - lastUI > 75) {
      $2("#vowel").textContent = ui.vowels && v?.vowel ? "\u5143\u97F3 " + v.vowel.toUpperCase() : "";
      lastUI = now;
      meter.style.transform = "scaleX(" + Math.min(1, (v?.level || 0) * 2.4) + ")";
      const tracking = r.tracking, live = tracking || usingMic;
      if (cal.disabled === tracking) cal.disabled = !tracking;
      const msg = camState === "starting" ? "\u6B63\u5728\u542F\u52A8\u9762\u6355" : micState === "micStarting" ? "\u6B63\u5728\u542F\u52A8\u9EA6\u514B\u98CE" : tracking ? usingMic ? "\u9762\u6355 + \u9EA6\u514B\u98CE" : "\u9762\u6355\u4E2D" : camState === "running" ? usingMic ? "\u9EA6\u514B\u98CE\u5F00\u542F \xB7 \u5BFB\u627E\u4EBA\u8138" : "\u5BFB\u627E\u4EBA\u8138" : usingMic ? "\u9EA6\u514B\u98CE\u53E3\u578B" : "\u5F85\u673A";
      if (msg !== prevStatus) {
        status.textContent = prevStatus = msg;
        status.style.setProperty("--dot", live ? "#29955d" : "#d49736");
      }
      const tip = tracking && !calibrated ? "\u6B63\u89C6\u955C\u5934\uFF0C\u653E\u677E\u8868\u60C5\u5E76\u95ED\u4E0A\u5634\uFF0C\u70B9\u51FB\u300C\u6821\u51C6\u300D\u3002" : camState === "running" && !tracking ? "\u8BF7\u6B63\u5BF9\u955C\u5934\uFF0C\u4FDD\u6301\u9762\u90E8\u5149\u7EBF\u5145\u8DB3\u3002" : usingMic ? tracking ? "\u6444\u50CF\u5934\u6355\u6349\u8868\u60C5\u548C\u5934\u90E8\u52A8\u4F5C\uFF0C\u9EA6\u514B\u98CE\u63A7\u5236\u53E3\u578B\u3002" : "\u9EA6\u514B\u98CE\u6839\u636E\u97F3\u91CF\u548C\u5143\u97F3\u63A7\u5236\u53E3\u578B\u3002\u65E0\u9700\u5F00\u542F\u6444\u50CF\u5934\u3002" : tracking ? "\u6444\u50CF\u5934\u6B63\u5728\u6355\u6349\u8868\u60C5\u548C\u5634\u578B\u3002\u6253\u5F00\u9EA6\u514B\u98CE\u53EF\u7528\u58F0\u97F3\u63A7\u5236\u53E3\u578B\u3002" : "\u53EF\u5355\u72EC\u5F00\u542F\u9EA6\u514B\u98CE\u8BF4\u8BDD\uFF0C\u4E5F\u53EF\u4EE5\u540C\u65F6\u4F7F\u7528\u6444\u50CF\u5934\u6355\u6349\u8868\u60C5\u3002";
      if (now > noticeUntil && help.textContent !== tip) help.textContent = tip;
    }
  }
  const game = pad.tick(now, dt, output && now - lastPacket < 750 ? remote?.game : void 0);
  if (paint) {
    av.advance(dt, 1 / dt);
    frameCount++;
    pad.paint(now);
    const c = $2("canvas"), res = c.width + " \xD7 " + c.height;
    if ($2("#spec").textContent !== res) $2("#spec").textContent = res;
  } else av.advanceParameters(dt);
  if (!output && count && ws.readyState === 1 && ws.bufferedAmount < 12e3) ws.send(JSON.stringify({ game, q: quality, rate: limit, p: av.getParameters(), ...ui.packet() }));
  if (now - statsAt >= 1e3) {
    const d = 1e3 / (now - statsAt);
    fps.textContent = Math.round(frameCount * d) + " FPS" + (camState === "running" ? "  \xB7  \u9762\u6355 " + Math.round(analyses * d) + " \u5E27/\u79D2" : "");
    meter.dataset.open = String(av.getParameters().mouthOpen);
    statsAt = now;
    frameCount = analyses = 0;
  }
}
function frame(t) {
  update(t);
  requestAnimationFrame(frame);
}
async function init() {
  await ui.start();
  cam.disabled = mic.disabled = false;
  statsAt = performance.now();
  requestAnimationFrame(frame);
  if (!output) {
    const timer2 = new Worker("/clock.js");
    timer2.onmessage = () => {
      if (count && (document.hidden || performance.now() - last > 75)) update(performance.now(), false);
    };
  }
}
onpagehide = () => {
  stopped = true;
  camera.stop();
  voice.stop();
  ws.close();
};
onpageshow = (e) => {
  if (e.persisted) location.reload();
};
init().catch((e) => {
  console.error(e);
  status.textContent = "\u52A0\u8F7D\u5931\u8D25";
  note("\u8BF7\u7528\u652F\u6301 WebGL 2 \u7684 Chrome \u6253\u5F00\uFF0C\u68C0\u67E5\u786C\u4EF6\u52A0\u901F\u662F\u5426\u5F00\u542F\u3002", Infinity);
});
$2("#gain").oninput = (e) => $2("output").textContent = Number(e.target.value).toFixed(2) + "\xD7";
if (!output) {
  let setClean = function(hide) {
    document.body.classList.toggle("clean", hide);
    clean.blur();
    clean.classList.remove("reveal");
    clean.setAttribute("aria-expanded", String(!hide));
    clean.title = hide ? "\u663E\u793A\u8BBE\u7F6E (Esc)" : "\u9690\u85CF\u8BBE\u7F6E \xB7 Esc \u6062\u590D";
    clean.setAttribute("aria-label", hide ? "\u663E\u793A\u8BBE\u7F6E" : "\u9690\u85CF\u8BBE\u7F6E");
  };
  const clean = $2("#clean");
  let timer2;
  clean.onclick = () => setClean(!document.body.classList.contains("clean"));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("clean")) setClean(false);
  });
  addEventListener("pointermove", (e) => {
    if (!document.body.classList.contains("clean")) return;
    const near = e.clientX > innerWidth - 70 && e.clientY < 70;
    clean.classList.toggle("reveal", near);
    clearTimeout(timer2);
    if (near) timer2 = setTimeout(() => clean.classList.remove("reveal"), 1400);
  });
}
