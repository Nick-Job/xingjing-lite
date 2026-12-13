// packages/runtime/src/engine/cloth-grid.js
function sampleLine(line2, fraction) {
  const lengths = [0];
  for (let i2 = 1; i2 < line2.length; i2++) lengths.push(lengths.at(-1) + Math.hypot(line2[i2][0] - line2[i2 - 1][0], line2[i2][1] - line2[i2 - 1][1]));
  const distance2 = Math.max(0, Math.min(1, fraction)) * lengths.at(-1);
  let i = 1;
  while (i < line2.length - 1 && lengths[i] < distance2) i++;
  const t = (distance2 - lengths[i - 1]) / Math.max(1e-9, lengths[i] - lengths[i - 1]);
  return line2[i - 1].map((v, axis) => v + (line2[i][axis] - v) * t);
}
var lineLength = (line2) => line2.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line2[i][0], p[1] - line2[i][1]), 0);
function crossingFraction(seam, tier) {
  let walked = 0;
  const total = lineLength(seam), hits = [];
  for (let i = 1; i < seam.length; i++) {
    const a = seam[i - 1], b = seam[i], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    for (let j = 1; j < tier.length; j++) {
      const c = tier[j - 1], d = tier[j], ex = d[0] - c[0], ey = d[1] - c[1], det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / det;
      const v = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / det;
      if (u >= -1e-8 && u <= 1 + 1e-8 && v >= -1e-8 && v <= 1 + 1e-8) hits.push((walked + u * length) / total);
    }
    walked += length;
  }
  const unique = hits.filter((v, i) => hits.findIndex((w) => Math.abs(v - w) < 1e-7) === i);
  if (unique.length !== 1) throw new RangeError("Each tier must cross every column exactly once");
  return unique[0];
}
function clothGrid(c) {
  const custom = !!(c.seams?.length || c.tiers?.length);
  const cols = c.seams?.length || (c.columns ?? 8);
  const seams = c.seams?.length ? c.seams : Array.from({ length: cols }, (_, k) => [sampleLine(c.waist, k / (cols - 1)), sampleLine(c.hem, k / (cols - 1))]);
  if (custom && seams.some((s) => lineLength(s) < 1)) throw new RangeError("Columns must have nonzero source length");
  const joints = seams.map((line2) => [0, ...c.tiers?.length ? c.tiers.map((t) => crossingFraction(line2, t)) : [0.5], 1]);
  for (const js of joints) if (js.some((v, i) => i > 0 && v - js[i - 1] < 1e-3)) throw new RangeError("Tier intersections must be ordered from waist to hem, with nonzero links");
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
    const cross = (i, j, l) => (rest[j] - rest[i]) * (rest[l + 1] - rest[i + 1]) - (rest[j + 1] - rest[i + 1]) * (rest[l] - rest[i]);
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
var array = (item, min = 0, max = Infinity) => (v, p, e) => {
  if (!Array.isArray(v)) {
    e.push(`${p}: expected an array`);
    return;
  }
  if (v.length < min || v.length > max) e.push(`${p}: expected ${min}..${max} items`);
  v.forEach((x, i) => item(x, `${p}[${i}]`, e));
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
  rig.eyes.forEach((eye, i) => {
    const curves = ["x0", "x1", "top", "bot"];
    if (options.draft && curves.every((key) => eye[key] === void 0)) return;
    if (curves.some((key) => eye[key] === void 0)) {
      errors.push(`rig.eyes[${i}]: supply all x0/x1/top/bot fields or omit all in a draft`);
      return;
    }
    if (eye.x0 >= eye.x1) errors.push(`rig.eyes[${i}].x1: must exceed x0`);
    if (eye.top.some((y, k) => y > eye.bot[k])) errors.push(`rig.eyes[${i}].top: must not exceed bottom curve`);
  });
  if (rig.mesh.fine.x0 >= rig.mesh.fine.x1 || rig.mesh.fine.y0 >= rig.mesh.fine.y1)
    errors.push("rig.mesh.fine: rectangle must have positive area");
  if (rig.view.padTop <= -1 || rig.view.padTop >= 1 || rig.view.padSide <= -0.5)
    errors.push("rig.view: margins must leave a positive viewport");
  for (const [i, strand] of (rig.strands ?? []).entries()) {
    if (strand.nodes.some((p, j) => j > 0 && p[0] === strand.nodes[j - 1][0] && p[1] === strand.nodes[j - 1][1]))
      errors.push(`rig.strands[${i}].nodes: consecutive nodes must differ`);
  }
  for (const [i, accessory] of (rig.accessories ?? []).entries()) {
    if (accessory.box[0] < 0 || accessory.box[1] < 0 || accessory.box[2] > rig.image.width || accessory.box[3] > rig.image.height)
      errors.push(`rig.accessories[${i}].box: rectangle must stay inside the image`);
    if (accessory.split <= 0 || accessory.split >= 1) errors.push(`rig.accessories[${i}].split: must be strictly between 0 and 1`);
    if (accessory.pivot.every((n, k) => n === accessory.tip[k])) errors.push(`rig.accessories[${i}].tip: must differ from pivot`);
    if (accessory.box[0] >= accessory.box[2] || accessory.box[1] >= accessory.box[3]) errors.push(`rig.accessories[${i}].box: rectangle must have positive area`);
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
    if (legs.split.some((p, i) => i > 0 && p[1] <= legs.split[i - 1][1]))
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
        if (points.some(([x, y]) => x < 0 || y < 0 || x >= rig.image.width || y >= rig.image.height))
          errors.push(`${path}.${key}: points must stay inside the image`);
      }
      if (arm.split.some((p, i) => i > 0 && p[1] <= arm.split[i - 1][1])) {
        errors.push(`${path}.split: y coordinates must increase`);
      } else {
        const splitX = (y) => {
          let i = 0;
          while (i < arm.split.length - 2 && y > arm.split[i + 1][1]) i++;
          const a = arm.split[i], b = arm.split[i + 1];
          const t = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
          return a[0] + (b[0] - a[0]) * t;
        };
        if ([arm.elbow, arm.wrist].some(([x, y]) => side === "left" ? splitX(y) <= x : splitX(y) >= x))
          errors.push(`${path}.split: must lie on the body side of elbow and wrist`);
      }
    }
  }
  for (const [i, cloth] of (rig.cloth ?? []).entries()) {
    if (!/^[A-Za-z0-9_-]+$/.test(cloth.name) || clothNames.has(cloth.name))
      errors.push(`rig.cloth[${i}].name: must be a unique layer-safe name`);
    if (cloth.parent !== void 0 && !clothNames.has(cloth.parent))
      errors.push(`rig.cloth[${i}].parent: must name an earlier cloth entry`);
    if ((cloth.columns ?? 2) < 2 || (cloth.rows ?? 2) < 2)
      errors.push(`rig.cloth[${i}]: columns and rows must be at least 2`);
    if (cloth.seams?.length === 1) errors.push(`rig.cloth[${i}].seams: at least two columns required`);
    if (cloth.seams?.length || cloth.tiers?.length) {
      if (cloth.seams?.some((s) => s.some((p, j) => j > 0 && p[1] <= s[j - 1][1]))) errors.push(`rig.cloth[${i}].seams: y must increase from waist to hem`);
      try {
        clothGrid(cloth);
      } catch (error) {
        errors.push(`rig.cloth[${i}]: ${error instanceof Error ? error.message : String(error)}`);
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
var sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var DEFAULT_FEATHER = 16;
function createHeadSideFade(head) {
  const outline = head?.weightOutline;
  if (!Array.isArray(outline) || outline.length < 3) return null;
  const feather = Number.isFinite(head.weightFeather) && head.weightFeather > 0 ? head.weightFeather : DEFAULT_FEATHER;
  function outsideBy(x, y) {
    let inside = false, best = Infinity;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [ax, ay] = outline[j], [bx, by] = outline[i];
      if (ay > y !== by > y && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
      const vx = bx - ax, vy = by - ay;
      const u = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      best = Math.min(best, Math.hypot(x - ax - vx * u, y - ay - vy * u));
    }
    return inside ? 0 : best;
  }
  return (x, y) => 1 - sstep(0, feather, outsideBy(x, y));
}

// packages/runtime/src/engine/legs.js
var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var rotate = (p, o, a) => {
  const x = p[0] - o[0], y = p[1] - o[1], c = Math.cos(a), s = Math.sin(a);
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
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
  const bones = [legs.left, legs.right].map((leg, i) => {
    const projectedU = distance(leg.hip, leg.knee), projectedV = distance(leg.knee, leg.ankle);
    const depth = Math.min(projectedU, projectedV) * 0.05;
    const u = Math.hypot(projectedU, depth), v = Math.hypot(projectedV, depth);
    const dx = leg.ankle[0] - leg.hip[0], dy = leg.ankle[1] - leg.hip[1];
    const cross = dx * (leg.knee[1] - leg.hip[1]) - dy * (leg.knee[0] - leg.hip[0]);
    return { ...leg, u, v, depth, lateral: cross / Math.hypot(dx, dy), side: Math.sign(cross) || (i ? 1 : -1) };
  });
  const headSide = createHeadSideFade(head);
  const hasTwist = (legs.twist ?? 0) > 0, maxYaw = (legs.twist ?? 0) * Math.PI / 180;
  const pelvisRadius = Math.max(1, ...bones.map((b) => Math.abs(b.hip[0] - legs.pelvis[0]) * 1.35));
  const shoulderRadius = Math.max(body.chest.rx, ...body.shoulders.map((s) => Math.abs(s.cx - body.chest.cx) + s.rx));
  const yaw = [0, 0], yawVelocity = [0, 0];
  let yawAcceleration = 0;
  const yawOffset = (x, center, radius, angle) => {
    const dx = x - center, front = Math.max(0, 1 - (dx / radius) ** 2);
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
        for (let i = 0; i < 3; i++) {
          const target = i ? drive[i - 1] : ws2;
          velocity[i] += (24 * 24 * (target - drive[i]) - 2 * 0.9 * 24 * velocity[i]) * h;
          drive[i] += velocity[i] * h;
        }
        if (hasTwist) for (let i = 0; i < 2; i++) {
          const target = i ? yaw[0] : targetYaw;
          yawVelocity[i] += (14 * 14 * (target - yaw[i]) - 2 * 0.95 * 14 * yawVelocity[i]) * h;
          yaw[i] += yawVelocity[i] * h;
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
    const lateral = bones.map((b, i) => b.lateral + b.side * legs.bend * Math.max(0, i ? -ws2 : ws2) ** 2);
    const strength = ws2 * ws2 + (bx / 10) ** 2;
    const width = legs.bend ** 2 / Math.min(...bones.map((b) => b.u + b.v)) * strength;
    const positive2 = (x) => (x + Math.hypot(x, width)) / 2;
    let drop = bob + legs.bend ** 2 / Math.min(...bones.map((b) => b.u + b.v)) * ws2 * ws2;
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i], h = hips[i], dx = h[0] - b.ankle[0];
      const reach = Math.sqrt(Math.max(0, b.u * b.u - lateral[i] ** 2)) + Math.sqrt(Math.max(0, b.v * b.v - lateral[i] ** 2));
      const required = b.ankle[1] - Math.sqrt(Math.max(0, reach * reach - dx * dx)) - h[1];
      drop += positive2(required - drop);
    }
    const solved = bones.map((b, i) => {
      const hip = [hips[i][0], hips[i][1] + drop], ankle = b.ankle;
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
        hip[0] + dx / d * along - dy / d * lateral[i],
        hip[1] + dy / d * along + dx / d * lateral[i]
      ];
      const depth = Math.sqrt(Math.max(0, height * height - lateral[i] ** 2));
      return {
        hip,
        knee,
        ankle,
        hip3: [...hip, 0],
        knee3: [...knee, depth],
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
    let i = 0;
    while (i < line2.length - 2 && y > line2[i + 1][1]) i++;
    const a = line2[i], b = line2[i + 1], t = clamp((y - a[1]) / (b[1] - a[1]), 0, 1);
    return a[0] + (b[0] - a[0]) * t;
  }
  function weights(x, y) {
    const right = y >= legs.split[0][1] ? Number(x >= splitX(y)) : smooth(splitX(y) - 4, splitX(y) + 4, x);
    const perBone = bones.map((b) => ({
      leg: smooth(legs.band[0], b.hip[1], y),
      shin: smooth(b.knee[1] - 45, b.knee[1] + 45, y),
      pin: 1 - smooth(b.ankle[1] - 55, b.ankle[1], y)
    }));
    return headSide ? { right, perBone, headSide: headSide(x, y) } : { right, perBone };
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
      const center = bodyPoint([head.pivotX, head.pivotY]);
      const correction = -legs.tilt * (1 - rejection) * F.trunk.head * weight;
      const q = rotate(counter, center, correction);
      counter[0] = q[0] + legs.shift * 1.12 * (F.trunk.head - F.trunk.chest) * weight;
      counter[1] = q[1];
    }
    if (hasTwist) {
      const waistY = body.chest.cy + Math.max(40, (legs.pelvis[1] - body.chest.cy) * 0.5);
      const blend = smooth(body.chest.cy, waistY, y);
      const angle = F.twist.shoulder + (F.twist.pelvis - F.twist.shoulder) * blend;
      const center = body.chest.cx + (legs.pelvis[0] - body.chest.cx) * blend;
      const radius = shoulderRadius + (pelvisRadius - shoulderRadius) * blend;
      const headRejection = !head ? 1 : side === 1 ? smooth(...head.weightBand, y) : 1 - (1 - smooth(...head.weightBand, y)) * side;
      counter[0] += yawOffset(_x, center, radius, angle) * headRejection;
    }
    let dx = 0, dy = 0;
    bones.forEach((_b, i) => {
      const f = F.bones[i], bw = w.perBone[i];
      const thigh = transform(p, f.upper);
      const shin = transform(p, f.lower);
      const qx = thigh[0] + (shin[0] - thigh[0]) * bw.shin;
      const qy = thigh[1] + (shin[1] - thigh[1]) * bw.shin;
      const side2 = i ? w.right : 1 - w.right;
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
var clamp2 = (x, a, b) => Math.max(a, Math.min(b, x));
var finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
var smooth2 = (a, b, x) => {
  const t = clamp2((x - a) / Math.max(1e-6, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var rotate2 = (p, o, a) => {
  const x = p[0] - o[0], y = p[1] - o[1], c = Math.cos(a), s = Math.sin(a);
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
};
var ARM_DEFAULTS = Object.freeze({ swing: 4, bend: 6, inward: 0.4 });
function createArms(arms, body, _legs = null) {
  if (!arms) return null;
  const swing = clamp2(finite(arms.swing, ARM_DEFAULTS.swing), 0, 10) * Math.PI / 180;
  const bend = clamp2(finite(arms.bend, ARM_DEFAULTS.bend), 0, 12) * Math.PI / 180;
  const inward = clamp2(finite(arms.inward, ARM_DEFAULTS.inward), 0, 1);
  const bones = [arms.left, arms.right];
  function splitX(line2, y) {
    let i = 0;
    while (i < line2.length - 2 && y > line2[i + 1][1]) i++;
    const a = line2[i], b = line2[i + 1];
    const t = clamp2((y - a[1]) / Math.max(1e-6, b[1] - a[1]), 0, 1);
    return a[0] + (b[0] - a[0]) * t;
  }
  function weights(x, y) {
    return bones.map((b, i) => {
      const upper = Math.max(1, b.elbow[1] - b.shoulder[1]);
      const lower = Math.max(1, b.wrist[1] - b.elbow[1]);
      const band2 = Math.max(1, Math.min(upper, lower, body.chest.ry) * 0.2);
      const boundary = splitX(b.split, y), outside = i ? x - boundary : boundary - x;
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
    return bones.map((b, i) => {
      const side = i ? "R" : "L", sign = i ? -1 : 1;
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
    F.forEach((b, i) => {
      if (!w[i].arm || !b.swing && !b.bend) return;
      const upper = b.swing ? rotate2(original, b.shoulder, b.swing) : original;
      const elbow = b.swing ? rotate2(b.elbow, b.shoulder, b.swing) : b.elbow;
      const lower = b.bend ? rotate2(upper, elbow, b.bend) : upper;
      p[0] += (upper[0] - original[0] + (lower[0] - upper[0]) * w[i].forearm) * w[i].arm;
      p[1] += (upper[1] - original[1] + (lower[1] - upper[1]) * w[i].forearm) * w[i].arm;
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
  const gaussian2 = (x, y, a) => a ? Math.exp(-(((x - a.cx) / a.rx) ** 2 + ((y - a.cy) / a.ry) ** 2)) : 0;
  const EYE_N = 24;
  const EYES = rig.eyes;
  function sampled(arr, u) {
    const f = Math.min(1, Math.max(0, u)) * (EYE_N - 1), i = Math.min(Math.floor(f), EYE_N - 2), t = f - i;
    return arr[i] + (arr[i + 1] - arr[i]) * t;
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
  function eyeLids(e, x, open, smile) {
    let du = 0, db = 0;
    for (const [k, w] of LID_TAPS) {
      const [a, c] = eyeLidsRaw(e, (x + k * LID_STEP - e.x0) / (e.x1 - e.x0), open, smile);
      du += a * w / 9;
      db += c * w / 9;
    }
    const u = Math.min(1, Math.max(0, (x - e.x0) / (e.x1 - e.x0)));
    const top = sampled(e.top, u), bot = sampled(e.bot, u);
    return { top, bot, b: 1 - open, lid: top + du, bc: bot + db };
  }
  function eyePartY(e, part, x, y, open, smile) {
    const L = eyeLids(e, x, open, smile);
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
  const sstep3 = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const sideFade = createHeadSideFade(HEAD) ?? (() => 1);
  function headWeight(x, y) {
    return (1 - sstep3(...HEAD.weightBand, y)) * sideFade(x, y);
  }
  function turnWeight(x, y) {
    return (1 - sstep3(...HEAD.turnBand, y)) * sideFade(x, y);
  }
  const STRANDS = rig.strands ?? [];
  function onPolyline(x, y, nodes) {
    let best = Infinity, bt = 0;
    const n = nodes.length - 1;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = nodes[i], [bx, by] = nodes[i + 1];
      const vx = bx - ax, vy = by - ay;
      const u = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
      const d = Math.hypot(x - ax - vx * u, y - ay - vy * u);
      if (d < best) {
        best = d;
        bt = (i + u) / n;
      }
    }
    return [best, bt];
  }
  function strandWeights(x, y, hair) {
    if (hair < 0.02) return [];
    const hits = [];
    let sum = 0;
    STRANDS.forEach((s, i) => {
      const [d, t] = onPolyline(x, y, s.nodes);
      const g = Math.exp(-((d / s.sigma) ** 2));
      if (g < 0.02) return;
      hits.push([i, g, t]);
      sum += g;
    });
    const norm = Math.max(1, sum);
    return hits.map(([i, g, t]) => [i, hair * g / norm * sstep3(0.04, 0.55, t), t]);
  }
  function baseWeights(x, y, hair = 1) {
    return {
      head: headWeight(x, y),
      turn: turnWeight(x, y),
      strands: strandWeights(x, y, hair),
      bunL: gaussian2(x, y, rig.buns?.bunL),
      bunR: gaussian2(x, y, rig.buns?.bunR),
      brow: gaussian2(x, y, rig.face.brow) * (1 - sstep3(...rig.face.brow.band, y)),
      // chin below the mouth line drops a little when the mouth opens
      jaw: gaussian2(x, y, rig.face.jaw) * sstep3(...rig.face.jaw.band, y),
      // per-feature depth for head turns (nose sticks out most, ears sit at the back)
      nose: gaussian2(x, y, rig.face.nose),
      mouth: gaussian2(x, y, rig.face.mouth),
      eyeA: gaussian2(x, y, rig.face.eyeA),
      eyeB: gaussian2(x, y, rig.face.eyeB),
      earR: gaussian2(x, y, rig.face.earR),
      earL: gaussian2(x, y, rig.face.earL),
      chest: gaussian2(x, y, BODY.chest),
      breath: 1 - sstep3(...BODY.breathBand, y),
      shoulder: BODY.shoulders.reduce((sum, area) => sum + gaussian2(x, y, area), 0),
      ...LEGS && { legs: LEGS.weights(x, y) },
      ...ARMS && { arms: ARMS.weights(x, y) }
    };
  }
  function turnOffset(x, y, ax, ay) {
    const nx = (x - HEAD.cx) / HEAD.rx, ny = (y - HEAD.cy) / HEAD.ry;
    const t = 1 - nx * nx - ny * ny;
    if (t <= 0) return [0, 0];
    const d = sstep3(0, 0.84, t);
    return [ax * HEAD.shiftX * d, -ay * HEAD.shiftY * d];
  }
  function rotateAround(p, cx, cy, a) {
    const c = Math.cos(a), s = Math.sin(a), dx = p[0] - cx, dy = p[1] - cy;
    p[0] = cx + dx * c - dy * s;
    p[1] = cy + dx * s + dy * c;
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
  function deformBase(x, y, w, P, phys, out) {
    const p = out;
    p[0] = x;
    p[1] = y;
    if (LEGS && !LEGS.pin(y)) return p;
    const g = phys.gain;
    for (const [i, wi, t] of w.strands) {
      const o = phys.strands?.[i];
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
      p[1] += (x - rig.face.brow.cx) * Math.sin(a);
    }
    p[1] += P.mouthOpen * 3.5 * w.jaw;
    const ax = P.angleX / 30, ay = P.angleY / 30;
    p[0] += ax * (8 * w.nose + 5 * w.mouth) + (x - rig.face.eyeA.cx) * 0.12 * ax * w.eyeA - (x - rig.face.eyeB.cx) * 0.12 * ax * w.eyeB - ax * 9 * w.earR + ax * 4 * w.earL - ax * 10 * (w.bunL + w.bunR);
    p[1] -= ay * (6 * w.nose + 3 * w.mouth);
    p[1] += (y - rig.face.eyeA.cy) * -0.06 * Math.abs(ay) * w.eyeA + (y - rig.face.eyeB.cy) * -0.06 * Math.abs(ay) * w.eyeB;
    applyHead(p, w.head, P, w.turn);
    applyBody(p, y, P, w.chest, w.breath, w.shoulder, w.legs);
    if (ARMS && w.arms.some((a) => a.arm > 0)) {
      const key = [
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
        LEGS?.frame(P)
      ];
      if (!armKey || key.some((v, i) => v !== armKey[i])) {
        armKey = key;
        armFrame = ARMS.frame(P, (point2) => {
          const q = [...point2], a = baseWeights(...point2, 0);
          applyHead(q, a.head, P, a.turn);
          applyBody(q, point2[1], P, a.chest, a.breath, a.shoulder, a.legs);
          return q;
        });
      }
      ARMS.apply(p, x, y, w.arms, P, armFrame);
    }
    return p;
  }
  const H = rig.hand;
  const ELBOW = H?.elbow ?? [0, 0], WRIST = H?.wrist ?? [0, 0];
  const KNUCKLE = H?.knuckle ?? [0, 0], CONTACT = H?.contact ?? [0, 0];
  const FOREARM_SHARE = H?.forearmShare ?? 0;
  function handWeights(x, y) {
    if (!H) return { arm: 0, wrist: 0, hand: 0, finger: 0, pinBottom: 0 };
    return {
      arm: 1 - sstep3(...H.armBand, y),
      wrist: 1 - sstep3(...H.wristBand, y),
      hand: 1 - sstep3(...H.handBand, y),
      finger: sstep3(...H.fingerXBand, x) * (1 - sstep3(...H.fingerYBand, y)),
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
  function deformHand(x, y, w, P, F, out) {
    let p = [x, y];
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
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (alpha[i] <= 3) continue;
    d[i] = Math.min(
      x ? d[i - 1] + 1 : boundary,
      y ? d[i - width] + 1 : boundary,
      x && y ? d[i - width - 1] + diagonal : boundary,
      y && x + 1 < width ? d[i - width + 1] + diagonal : boundary
    );
  }
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
    const i = y * width + x;
    if (!alpha[i] || alpha[i] <= 3) continue;
    d[i] = Math.min(
      d[i],
      x + 1 < width ? d[i + 1] + 1 : boundary,
      y + 1 < height ? d[i + width] + 1 : boundary,
      x && y + 1 < height ? d[i + width - 1] + diagonal : boundary,
      x + 1 < width && y + 1 < height ? d[i + width + 1] + diagonal : boundary
    );
  }
  return d;
}
function gaussian(x, y, e) {
  return Math.exp(-(((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2));
}
function rigHeight(x, y, rig) {
  const r2 = ((x - rig.head.cx) / rig.head.rx) ** 2 + ((y - rig.head.cy) / rig.head.ry) ** 2;
  let h = rig.head.rx * 0.8 * Math.sqrt(Math.max(0, 1 - r2)) + rig.body.chest.rx * 0.23 * gaussian(x, y, rig.body.chest);
  h += rig.face.nose.rx * 0.2 * gaussian(x, y, rig.face.nose);
  for (const [cx, cy] of rig.cheeks) h += rig.head.rx * 0.012 * gaussian(x, y, { cx, cy, rx: rig.head.rx * 0.3, ry: rig.head.ry * 0.16 });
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
      for (let i = 0; i < length; i++) {
        output2[start + i * step] = sum / count2;
        const add = i + radius + 1, remove = i - radius;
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
  for (let i = 0; i < relief.length; i++) relief[i] = alpha[i] > 128 ? fine[i] - coarse[i] : 0;
  const gradient = new Float32Array(luminance.length * 2);
  const at = (x, y) => relief[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (alpha[i] <= 128) continue;
    gradient[2 * i] = Math.max(-1, Math.min(1, -(at(x + 1, y) - at(x - 1, y)) * 4));
    gradient[2 * i + 1] = Math.max(-1, Math.min(1, -(at(x, y + 1) - at(x, y - 1)) * 4));
  }
  return gradient;
}
function generateNormals(alpha, width, height, rect, rig, inflate = true, luminance) {
  const cropped = !!rig && rect[0] === 0 && rect[1] === 0 && rect[2] === rig.image.width && rect[3] === rig.image.height;
  const distances = silhouetteDistance(alpha, width, height, cropped), heights = new Float32Array(alpha.length);
  const dx = rect[2] / width, dy = rect[3] / height, unit2 = Math.min(dx, dy);
  const depth = Math.min(rect[2], rect[3]) * 0.08;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    heights[i] = (inflate ? Math.sqrt(distances[i] * unit2 * depth) * 0.55 : 0) + (rig ? rigHeight(rect[0] + (x + 0.5) * dx, rect[1] + (y + 0.5) * dy, rig) : 0);
  }
  const radius = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  heights.set(boxBlur(boxBlur(heights, width, height, radius), width, height, radius));
  const detail = luminance ? detailGradient(luminance, alpha, width, height) : null;
  const normals = new Uint8Array(width * height * 4);
  const sample = (x, y) => heights[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const nx = -(sample(x + 2, y) - sample(x - 2, y)) / (4 * dx), ny = -(sample(x, y + 2) - sample(x, y - 2)) / (4 * dy);
    const len = Math.hypot(nx, ny, 1), i = (y * width + x) * 4, j = y * width + x;
    normals[i] = Math.round((nx / len * 0.5 + 0.5) * 255);
    normals[i + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
    normals[i + 2] = Math.round(((detail?.[2 * j] ?? 0) * 0.5 + 0.5) * 255);
    normals[i + 3] = Math.round(((detail?.[2 * j + 1] ?? 0) * 0.5 + 0.5) * 255);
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
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = pixels[4 * i + 3];
    luminance[i] = (0.2126 * pixels[4 * i] + 0.7152 * pixels[4 * i + 1] + 0.0722 * pixels[4 * i + 2]) / 255;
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
    const value = data[key], [min, max] = ranges[key];
    if (typeof value !== "number" || !Number.isFinite(value) || colors.has(key) && !Number.isInteger(value)) return null;
    result[key] = Math.max(min, Math.min(max, value));
  }
  return result;
}

// packages/runtime/src/lighting/shading.ts
var TERMINATOR = -0.1;
var DETAIL_SCALE = 0.9;
var SHADOW_SATURATION = 1;
var MAX_IRRADIANCE = 1.06;
function shadowOffset(x, y) {
  return [(0.5 - x) * 0.12, (0.5 - y) * 0.12];
}
function headRotation(angleX, angleY, angleZ, maxRoll) {
  const yaw = angleX * Math.PI / 180, pitch = angleY * Math.PI / 180, roll = -angleZ / 30 * maxRoll;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return [
    cr * cy,
    sr * cy,
    -sy,
    cr * sy * sp - sr * cp,
    sr * sy * sp + cr * cp,
    cy * sp,
    cr * sy * cp + sr * sp,
    sr * sy * cp - cr * sp,
    cy * cp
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
    uniform sampler2D uNormal; in float vHeadWeight; in vec2 vScreen;
    uniform mat3 uHeadRotation; uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uAmbientColor;
    uniform vec4 uLighting; uniform vec4 uSurface; uniform float uAspect; uniform int uCel;`).replace("outColor = c * uAlpha;", `
      // RG hold the smooth surface normal, BA the painting's relief (see lighting/normals.ts).
      vec4 encoded = texture(uNormal, materialUv);
      vec2 base = encoded.rg * 2.0 - 1.0;
      vec3 n = vec3(base, sqrt(max(0.0, 1.0 - dot(base, base))));
      n = normalize(n + vec3((encoded.ba * 2.0 - 1.0) * uSurface.w * ${DETAIL_SCALE.toFixed(3)}, 0.0));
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
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(prog, i).name.replace("[0]", "");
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
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i;
      rest[k * 2] = xs[i];
      rest[k * 2 + 1] = ys[j];
      uv[k * 2] = (xs[i] - rx) / rw;
      uv[k * 2 + 1] = (ys[j] - ry) / rh;
    }
    const tris = [], lines = [];
    const alphaH = alpha.length / alphaW;
    const ax = alphaW === 1 ? 0 : 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x0 = Math.floor(xs[i] - rx) * ax - 2, x1 = Math.ceil(xs[i + 1] - rx) * ax + 2;
      const y0 = Math.floor(ys[j] - ry) * ax - 2, y1 = Math.ceil(ys[j + 1] - ry) * ax + 2;
      let any = false;
      for (let y = Math.max(0, y0); y < Math.min(alphaH, y1) && !any; y += 1)
        for (let x = Math.max(0, x0); x < Math.min(alphaW, x1); x += 1)
          if (alpha[y * alphaW + x] > 3) {
            any = true;
            break;
          }
      if (!any) continue;
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      tris.push(a, b, c, b, d, c);
      lines.push(a, b, a, c, b, c);
      if (i === cols - 1) lines.push(b, d);
      if (j === rows - 1) lines.push(c, d);
    }
    return { rect, cols, rows, rest, uv, pos: new Float32Array(rest), tris: new Uint32Array(tris), lines: new Uint32Array(lines) };
  }
  class Renderer {
    // padTop / padSide: margin around the image, as a share of its height / width. A negative
    // padTop pushes the top of the image above the canvas (hides a cut-off top edge).
    constructor(canvas, { padTop = 0, padSide = 0, fit = "contain" } = {}) {
      this.pad = { top: padTop, side: padSide };
      this.fit = fit;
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
        for (let i = 0; i < weights.length; i++) weights[i] = engine.headWeight(layer.mesh.rest[i * 2], layer.mesh.rest[i * 2 + 1]);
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
      const s = (this.fit === "cover" ? Math.max : Math.min)(w / (IMG.w * (1 + 2 * this.pad.side)), h / (IMG.h * (1 + this.pad.top)));
      const ox = (w - IMG.w * s) / 2, oy = (h - IMG.h * s) / (this.fit === "cover" ? 2 : 1);
      this.scale = [2 * s / w, -2 * s / h];
      this.offset = [-1 + 2 * ox / w, 1 - 2 * oy / h];
      this.pxScale = s;
      this.pxOff = [ox, oy];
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
        gl.bindTexture(gl.TEXTURE_2D, L.normal);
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
    toImage(cx, cy) {
      if (!this.pxOff) return null;
      const dpr = this.canvas.width / this.canvas.clientWidth;
      return [(cx * dpr - this.pxOff[0]) / this.pxScale, (cy * dpr - this.pxOff[1]) / this.pxScale];
    }
  }
  return { Renderer, buildGrid };
}

// packages/runtime/src/engine/physics.js
function createPhysics(engine, rig) {
  const { applyHead, applyBody, TASSELS, tasselAnchor } = engine;
  const STRANDS = (rig.strands ?? []).map((strand) => {
    if (strand.nodes.length === 4) return strand;
    const nodes = Array.from({ length: 4 }, (_, i) => {
      const f = i / 3 * (strand.nodes.length - 1);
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
        for (let i = 0; i < sub; i++) {
          const t = this.time + i * h;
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
        for (let i = 0; i < sub; i++) {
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
        for (let i = 0; i < FRINGE; i++) {
          const l = snap[Math.max(0, i - 1)], r = snap[Math.min(FRINGE - 1, i + 1)];
          for (const a of [0, 1]) O[i][j][a] = snap[i][a] * 0.5 + (l[a] + r[a]) * 0.25;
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
        for (let i = 0; i < sub; i++) {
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
var dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
function solve(matrix, rhs) {
  const n = rhs.length, l = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let v = matrix[i][j];
    for (let k = 0; k < j; k++) v -= l[i][k] * l[j][k];
    l[i][j] = i === j ? Math.sqrt(Math.max(1e-18, v)) : v / l[j][j];
  }
  const y = [], x = [];
  for (let i = 0; i < n; i++) y[i] = (rhs[i] - dot(l[i].slice(0, i), y)) / l[i][i];
  for (let i = n - 1; i >= 0; i--) {
    let v = y[i];
    for (let j = i + 1; j < n; j++) v -= l[j][i] * x[j];
    x[i] = v / l[i][i];
  }
  return x;
}
function eigenSymmetric(input) {
  const a = input.map((r) => [...r]), n = a.length, u = a.map((_, i) => a.map((_2, j) => +(i === j)));
  for (let it = 0; it < 100 * n * n; it++) {
    let p = 0, q = 1, largest = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(a[i][j]) > largest) {
      largest = Math.abs(a[i][j]);
      p = i;
      q = j;
    }
    if (largest < 1e-12) break;
    const phi = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(phi), s = Math.sin(phi);
    const app = a[p][p], aqq = a[q][q], apq = a[p][q];
    for (let k = 0; k < n; k++) if (k !== p && k !== q) {
      const x = a[k][p], y = a[k][q];
      a[k][p] = a[p][k] = c * x - s * y;
      a[k][q] = a[q][k] = s * x + c * y;
    }
    a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    a[p][q] = a[q][p] = 0;
    for (let k = 0; k < n; k++) {
      const x = u[k][p], y = u[k][q];
      u[k][p] = c * x - s * y;
      u[k][q] = s * x + c * y;
    }
  }
  return { values: a.map((r, i) => r[i]), vectors: u };
}
function pendulumSystem(lengths, gravity, zeta, highModeDamping = 1) {
  const mass = lengths.map((_, i) => lengths.slice(i).reduce((s, x) => s + x, 0));
  const coefficient = lengths.map((li, i) => lengths.map((lj, j) => mass[Math.max(i, j)] * li * lj));
  const stiffness = lengths.map((li, i) => gravity * mass[i] * li);
  const rootK = stiffness.map(Math.sqrt);
  const e = eigenSymmetric(coefficient.map((r, i) => r.map((v, j) => v / rootK[i] / rootK[j])));
  const firstMode = e.values.indexOf(Math.max(...e.values));
  const damping = lengths.map((_, i) => lengths.map((_2, j) => rootK[i] * rootK[j] * e.values.reduce((s, v, k) => s + e.vectors[i][k] * e.vectors[j][k] * 2 * zeta * Math.sqrt(v) * (k === firstMode ? 1 : highModeDamping), 0)));
  return { lengths, mass, coefficient, stiffness, damping, frequencies: e.values.map((v) => 1 / Math.sqrt(v) / (2 * Math.PI)).sort((a, b) => a - b), angles: lengths.map(() => 0), velocities: lengths.map(() => 0) };
}
function pendulumEnergy(s, q = s.angles, v = s.velocities) {
  let energy = s.stiffness.reduce((sum, k, i) => sum + k * (1 - Math.cos(q[i])), 0);
  for (let i = 0; i < q.length; i++) for (let j = 0; j < q.length; j++) energy += 0.5 * s.coefficient[i][j] * Math.cos(q[i] - q[j]) * v[i] * v[j];
  return energy;
}
function stepPendulum(s, h, ax = 0, gravityRatio = 1) {
  const q = s.angles, v = s.velocities;
  const m = s.coefficient.map((row, i) => row.map((a, j) => a * Math.cos(q[i] - q[j])));
  const rhs = q.map((angle, i) => dot(m[i], v) + h * (-s.stiffness[i] * gravityRatio * Math.sin(angle) - ax * s.mass[i] * s.lengths[i] * Math.cos(angle) - s.coefficient[i].reduce((sum, a, j) => sum + a * Math.sin(angle - q[j]) * v[j] * v[j], 0)));
  let nextV = solve(m.map((row, i) => row.map((a, j) => a + h * s.damping[i][j])), rhs);
  let nextQ = q.map((a, i) => a + h * nextV[i]);
  if (ax === 0 && gravityRatio === 1) {
    const old = pendulumEnergy(s), potential = pendulumEnergy(s, nextQ, nextV.map(() => 0)), next2 = pendulumEnergy(s, nextQ, nextV);
    if (next2 > old) {
      if (potential > old) {
        nextQ = [...q];
        nextV = v.map((x) => x * 0.999);
      } else {
        const scale = Math.sqrt(Math.max(0, (old - potential) / Math.max(1e-30, next2 - potential)));
        nextV = nextV.map((x) => x * scale);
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
  for (let i = 1; i < line2.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(line2[i][0] - line2[i - 1][0], line2[i][1] - line2[i - 1][1]));
  const total = lengths.at(-1);
  return Array.from({ length: n }, (_, k) => {
    const d = total * k / (n - 1);
    let i = 1;
    while (i < line2.length - 1 && lengths[i] < d) i++;
    const u = (d - lengths[i - 1]) / Math.max(1e-9, lengths[i] - lengths[i - 1]);
    return [0, 1].map((a) => line2[i - 1][a] + (line2[i][a] - line2[i - 1][a]) * u);
  });
}
function createCloth(engine, rig) {
  const { baseWeights, deformBase } = engine;
  const TUNE = { bounceHz: 2.6, zeta: 0.25 };
  const metersPerPixel = rig.legs ? 0.8 / ((Math.hypot(...rig.legs.left.ankle.map((v, i) => v - rig.legs.left.hip[i])) + Math.hypot(...rig.legs.right.ankle.map((v, i) => v - rig.legs.right.hip[i]))) / 2) : 1.6 / rig.image.height;
  const inertiaLength = 0.8;
  const garments = (rig.cloth ?? []).map((c) => {
    const grid = clothGrid(c);
    const cols = grid.custom ? grid.cols : c.columns ?? 8, rows = grid.custom ? grid.rows : c.rows ?? 5;
    const top = resample(c.waist, cols), bot = resample(c.hem, cols);
    const rest = new Float64Array(rows * cols * 2);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const v = r / (rows - 1), i = (r * cols + k) * 2;
      rest[i] = top[k][0] + (bot[k][0] - top[k][0]) * v;
      rest[i + 1] = top[k][1] + (bot[k][1] - top[k][1]) * v;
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
      weights: (grid.custom ? grid.top : top).map(([x, y]) => baseWeights(x, y, 0)),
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
  function locate(g, x, y) {
    const bounded = g.grid.custom || g.pinned.some(Boolean);
    let best = null;
    for (let r = 0; r < g.rows - 1; r++) for (let k = 0; k < g.cols - 1; k++) {
      const q = [(r * g.cols + k) * 2, (r * g.cols + k + 1) * 2, ((r + 1) * g.cols + k + 1) * 2, ((r + 1) * g.cols + k) * 2];
      const [ax, ay, bx, by, cx, cy, dx, dy] = q.flatMap((i) => [g.rest[i], g.rest[i + 1]]);
      let s = 0.5, t = 0.5;
      for (let it = 0; it < 10; it++) {
        const fx = ax * (1 - s) * (1 - t) + bx * s * (1 - t) + cx * s * t + dx * (1 - s) * t - x;
        const fy = ay * (1 - s) * (1 - t) + by * s * (1 - t) + cy * s * t + dy * (1 - s) * t - y;
        const sx = (bx - ax) * (1 - t) + (cx - dx) * t, sy = (by - ay) * (1 - t) + (cy - dy) * t;
        const tx = (dx - ax) * (1 - s) + (cx - bx) * s, ty = (dy - ay) * (1 - s) + (cy - by) * s;
        const det = sx * ty - sy * tx;
        if (Math.abs(det) < 1e-9) break;
        s -= (fx * ty - fy * tx) / det;
        t -= (sx * fy - sy * fx) / det;
      }
      let miss = Math.max(0, -s, s - 1) + Math.max(0, -t, t - 1);
      if (bounded) {
        const u = Math.max(0, Math.min(1, s)), v = Math.max(0, Math.min(1, t));
        const px = ax * (1 - u) * (1 - v) + bx * u * (1 - v) + cx * u * v + dx * (1 - u) * v;
        const py = ay * (1 - u) * (1 - v) + by * u * (1 - v) + cy * u * v + dy * (1 - u) * v;
        miss = Math.hypot(px - x, py - y);
      }
      if (!best || miss < best.miss) best = { q, s, t, miss };
    }
    best.s = Math.min(bounded ? 1 : 4, Math.max(bounded ? 0 : -3, best.s));
    best.t = Math.min(bounded ? 1 : 4, Math.max(bounded ? 0 : -3, best.t));
    if (bounded) {
      const point2 = [0, 0];
      place(g.rest, best, point2);
      best.offset = [x - point2[0], y - point2[1]];
    }
    return best;
  }
  function place(p, loc, out) {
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
    g.parentLoc = g.top.map(([x, y]) => locate(g.parent, x, y));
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
      for (let i = 0; i < mesh.rest.length; i += 2) locs.push(locate(g, mesh.rest[i], mesh.rest[i + 1]));
      g.meshes.push({ mesh, locs });
    }
    step(P, dt, phys) {
      if (dt < 0) return;
      const elapsed = Math.min(dt, 0.05), sub = Math.max(1, Math.ceil(elapsed * 240)), h = elapsed / sub;
      const a = [0, 0];
      for (const g of garments) {
        const { cols, rows, rest, target, out, angle, angularVelocity, lowerAngle, lowerAngularVelocity, bounce, bounceVelocity } = g;
        const { stiffness, damping, max, swing, follow, cohesion: cohesion2, wind, responseGain, tierGain, highModeDamping } = g.tuning;
        const gain = this.gain * (responseGain ?? 1);
        const pivots = new Float64Array(cols * 2), renderPivots = new Float64Array(cols * 2), acceleration = new Float64Array(cols * 2);
        for (let k = 0; k < cols; k++) {
          if (g.parent) place(g.parent.physicalOut, g.parentLoc[k], a);
          else deformBase(g.top[k][0], g.top[k][1], g.weights[k], P, phys, a);
          pivots[k * 2] = a[0];
          pivots[k * 2 + 1] = a[1];
          if (g.parent) place(g.parent.out, g.parentLoc[k], a);
          renderPivots[k * 2] = a[0];
          renderPivots[k * 2 + 1] = a[1];
          for (let axis = 0; axis < 2; axis++) {
            const i = k * 2 + axis;
            const velocity = g.previous && elapsed > 0 ? (pivots[i] - g.previous[i]) / elapsed : 0;
            acceleration[i] = elapsed > 0 ? (velocity - g.pivotVelocity[i]) / elapsed : 0;
            g.pivotVelocity[i] = velocity;
          }
          for (let r = 0; r < rows; r++) {
            const i = (r * cols + k) * 2;
            target[i] = rest[i] + a[0] - g.top[k][0];
            target[i + 1] = rest[i + 1] + a[1] - g.top[k][1];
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
            const breeze = (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.3) * 0.4) * max * wind;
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
              const vertical = max * 0.1 * Math.tanh(bounce[k] * renderGain / (max * 0.1));
              const limit2 = 2 * Math.asin(Math.min(0.95, (max - Math.abs(vertical)) / (2 * length)));
              const root = g.pendulums[k].angles[0];
              const angles = g.pendulums[k].angles.map((v) => {
                const displayed = bendGain === 1 ? v : root + (v - root) * bendGain;
                return limit2 * Math.tanh(displayed * renderGain / limit2);
              });
              const joints = [Array.from(anchors.slice(k * 2, k * 2 + 2))];
              for (let j = 0; j < angles.length; j++) {
                const a2 = sampleLine(seam, js[j]), b = sampleLine(seam, js[j + 1]), x = b[0] - a2[0], y = b[1] - a2[1], theta = angles[j];
                joints.push([joints[j][0] + x * Math.cos(theta) + y * Math.sin(theta), joints[j][1] - x * Math.sin(theta) + y * Math.cos(theta)]);
              }
              for (let r = 0; r < rows; r++) {
                const v = g.grid.fractions[k][r];
                let j = 0;
                while (j < angles.length - 1 && v > js[j + 1] + 1e-9) j++;
                const a2 = sampleLine(seam, js[j]), b = sampleLine(seam, v), u = (v - js[j]) / (js[j + 1] - js[j]);
                const theta = angles[j] * (1 - 0.1 * (1 - follow) * (1 - u)), x = b[0] - a2[0], y = b[1] - a2[1], i = (r * cols + k) * 2;
                destination[i] = joints[j][0] + x * Math.cos(theta) + y * Math.sin(theta);
                destination[i + 1] = joints[j][1] - x * Math.sin(theta) + y * Math.cos(theta) + vertical * v;
              }
            }
          };
          renderCustom(g.physicalOut, pivots, 1);
          renderCustom(out, renderPivots, gain, tierGain);
          continue;
        }
        for (let n = 0; n < sub; n++) {
          const t = this.time + (n + 1) * h;
          const breeze = (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.3) * 0.4) * max * wind;
          for (let k = 0; k < cols; k++) {
            if (g.pinned[k]) continue;
            const i = k * 2, bottom = ((rows - 1) * cols + k) * 2;
            const length = Math.max(1, Math.hypot(rest[bottom] - rest[i], rest[bottom + 1] - rest[i + 1]));
            const effectiveGravity = Math.max(g.gravity * 0.1, g.gravity - acceleration[i + 1]);
            const link = inertiaLength * length / 2;
            const omega2 = effectiveGravity / link * frequencyMultiplier * frequencyMultiplier;
            const omega = Math.sqrt(omega2), zeta = TUNE.zeta * damping;
            const low = omega * Math.sqrt(2 - Math.SQRT2), high = omega * Math.sqrt(2 + Math.SQRT2);
            const alpha = 2 * zeta * low * high / (low + high), beta = 2 * zeta / (low + high);
            const delta = angle[k] - lowerAngle[k], c = Math.cos(delta), s = Math.sin(delta);
            const v1 = angularVelocity[k], v2 = lowerAngularVelocity[k];
            const ax = Math.max(-8 * g.gravity, Math.min(8 * g.gravity, acceleration[i]));
            const force = (ax - effectiveGravity * breeze / length) / link;
            const damp1 = alpha * (2 * v1 + c * v2) + beta * 2 * omega2 * v1;
            const damp2 = alpha * (c * v1 + v2) + beta * omega2 * v2;
            const b1 = -2 * omega2 * Math.sin(angle[k]) - s * v2 * v2 - 2 * force * Math.cos(angle[k]) - damp1;
            const b2 = -omega2 * Math.sin(lowerAngle[k]) + s * v1 * v1 - force * Math.cos(lowerAngle[k]) - damp2;
            const determinant = 2 - c * c;
            angularVelocity[k] += (b1 - c * b2) / determinant * h;
            lowerAngularVelocity[k] += (2 * b2 - c * b1) / determinant * h;
            angle[k] += angularVelocity[k] * h;
            lowerAngle[k] += lowerAngularVelocity[k] * h;
            bounceVelocity[k] += (-verticalOmega * verticalOmega * bounce[k] - 2 * verticalOmega * bounceVelocity[k] - acceleration[i + 1] * 0.15) * h;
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
                const i = (r * cols + k) * 2;
                destination[i] = rest[i] + anchors[top] - rest[top];
                destination[i + 1] = rest[i + 1] + anchors[top + 1] - rest[top + 1];
              }
              continue;
            }
            const length = Math.max(1, Math.hypot(rest[bottom] - rest[top], rest[bottom + 1] - rest[top + 1]));
            const vertical = max * 0.1 * Math.tanh(bounce[k] * renderGain / (max * 0.1));
            const limit2 = 2 * Math.asin(Math.min(0.95, (max - Math.abs(vertical)) / (2 * length)));
            const theta = limit2 * Math.tanh(angle[k] * renderGain / limit2);
            const lower = limit2 * Math.tanh(lowerAngle[k] * renderGain / limit2);
            const bend = 0.1 * (1 - follow);
            const halfX = (rest[bottom] - rest[top]) / 2, halfY = (rest[bottom + 1] - rest[top + 1]) / 2;
            const jointX = anchors[top] + halfX * Math.cos(theta) + halfY * Math.sin(theta);
            const jointY = anchors[top + 1] - halfX * Math.sin(theta) + halfY * Math.cos(theta);
            for (let r = 0; r < rows; r++) {
              const v = r / (rows - 1), i = (r * cols + k) * 2, first = v <= 0.5;
              const u = first ? v * 2 : (v - 0.5) * 2;
              const rotation = (first ? theta : lower) * (1 - bend + bend * u), c = Math.cos(rotation), s = Math.sin(rotation);
              const x = halfX * u, y = halfY * u;
              destination[i] = (first ? anchors[top] : jointX) + x * c + y * s;
              destination[i + 1] = (first ? anchors[top + 1] : jointY) - x * s + y * c + vertical * v;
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
          place(g.out, locs[v], p);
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
  const sstep3 = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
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
    const pad = 0.07;
    const inside = (v, lo, hi) => v >= lo - (prev ? pad : 0) && v < hi + (prev ? pad : 0);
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
  function mouthLineY(x) {
    return MOUTH.cy + (x - MOUTH.cx) * Math.tan(MOUTH.angle);
  }
  function mouthCenterX() {
    return MOUTH_AREA.cx;
  }
  function mouthInner(x, y) {
    const c = Math.cos(-MOUTH_AREA.angle), s = Math.sin(-MOUTH_AREA.angle);
    const dx = x - MOUTH_AREA.cx, dy = y - MOUTH_AREA.cy;
    const u = (dx * c - dy * s) / MOUTH_AREA.rx, v = (dx * s + dy * c) / MOUTH_AREA.ry;
    return 1 - sstep3(0.55, 0.95, Math.hypot(u, v));
  }
  function createSprites(R, sheet, imgs, buildGrid, alphaOf2) {
    const items = /* @__PURE__ */ Object.create(null);
    const shut = (n) => /^eyes_(closed|smile)(?:_[01])?$/.test(n);
    const order = (n) => shut(n) ? 1 : n.startsWith("eyes_") ? 0 : OPEN_MOUTHS.has(n) ? 3 : 2;
    const entries = Object.entries(sheet.layers).sort((x, y) => order(x[0]) - order(y[0]));
    for (const [name, rect] of entries) {
      const mesh = buildGrid(rect, rig.mesh.spriteCell, alphaOf2(imgs[name]), imgs[name].width);
      const W = [], inner = [];
      for (let k = 0; k < mesh.rest.length / 2; k++) {
        const x = mesh.rest[k * 2], y = mesh.rest[k * 2 + 1];
        W.push(baseWeights(x, y, 0));
        inner.push(name.startsWith("mouth") ? mouthInner(x, y) : 0);
      }
      const halfEye = name === "eyes_half_0" ? 0 : name === "eyes_half_1" ? 1 : void 0;
      const layer = R.addLayer(name, imgs[name], mesh, { color: [0.4, 1, 0.8, 0.6], halfEye });
      layer.visible = false;
      items[name] = { mesh, W, inner, layer };
    }
    const eyesDrawn = [0, 1].map((i) => Boolean(items[`eyes_closed_${i}`] && items[`eyes_half_${i}`]));
    const mouthShapes = { ...MOUTH_SHAPES };
    if (items.mouth_e) mouthShapes.e = { sprite: "mouth_e", ref: 0.65, width: 1 };
    if (items.mouth_u) mouthShapes.u = { sprite: "mouth_u", ref: 0.75, width: 1 };
    const mouthsDrawn = Object.values(mouthShapes).some((def) => items[def.sprite]);
    const frameFor = (want, i) => {
      if (want === "eyes_smile" && !items[`eyes_smile_${i}`]) want = "eyes_closed";
      return want === "open" || items[`${want}_${i}`] ? want : "open";
    };
    const tmp = [0, 0];
    let lastShape = null;
    const eyeState = [0, 1].map(() => ({ cur: "open", prev: "open", t: 1 }));
    function place(item, P, phys, squash, width = 1) {
      const r = item.mesh.rest, o = item.mesh.pos;
      for (let k = 0; k < item.W.length; k++) {
        let x = r[k * 2];
        let y = r[k * 2 + 1];
        const w = item.inner[k];
        if (w > 0) {
          const line2 = mouthLineY(x);
          y = line2 + (y - line2) * (1 + (squash - 1) * w);
          x = mouthCenterX() + (x - mouthCenterX()) * (1 + (width - 1) * w);
        }
        deformBase(x, y, item.W[k], P, phys, tmp);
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
        eyes.forEach(([open, smile], i) => {
          const st = eyeState[i];
          const drawn = spec?.eyes && items[`${spec.eyes}_${i}`] ? spec.eyes : null;
          const want = frameFor((drawn && spec.blink === false ? drawn : eyeSprite(open, smile, drawn)) ?? "open", i);
          if (want !== st.cur) {
            st.prev = st.cur;
            st.cur = want;
            st.t = 0;
          }
          st.t = dt > 0 ? Math.min(1, st.t + dt / EYE_FADE_SEC) : 1;
          const k = sstep3(0, 1, st.t);
          const show = (name, alpha) => {
            if (name === "open" || alpha <= 1e-3) return;
            const it = items[`${name}_${i}`];
            if (!it) return;
            it.layer.visible = true;
            it.layer.alpha = alpha;
            place(it, P, phys, 1);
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
          covered[i] = st.cur !== "open" && k >= 0.999;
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
          place(closed, P, phys, 1);
        }
        if (mt && !(showClosed && mt === closed)) {
          mt.layer.visible = true;
          mt.layer.alpha = sstep3(MOUTH_OPEN_MIN, MOUTH_OPEN_MIN + 0.04, P.mouthOpen);
          const squash = Math.min(1.1, Math.max(0.5, P.mouthOpen / def.ref));
          place(mt, P, phys, squash, def.width);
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
function opaqueRect(alpha, width, height, pad = 6) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (alpha[row + x] > 3) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const left = Math.max(0, x0 - pad), top = Math.max(0, y0 - pad);
  return [left, top, Math.min(width, x1 + 1 + pad) - left, Math.min(height, y1 + 1 + pad) - top];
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
    for (let i = 0; i < mesh.rest.length; i += 2) {
      const w = baseWeights(mesh.rest[i], mesh.rest[i + 1], 0);
      weights.push({ ...w, brow: 0, jaw: 0 });
    }
    const layer = renderer.addLayer(`overlay_${item.name}`, crop(img, rect), mesh);
    layer.visible = false;
    items.set(item.name, { mesh, weights, layer });
  }
  return {
    /** Shows the named overlays and hides the rest. Unknown names are ignored. */
    set(names) {
      const selected = new Set(names);
      for (const [name, item] of items) item.layer.visible = selected.has(name);
    },
    update(P, phys, deformBase, out) {
      for (const { mesh, weights, layer } of items.values()) {
        if (!layer.visible) continue;
        for (let i = 0; i < weights.length; i++) {
          deformBase(mesh.rest[i * 2], mesh.rest[i * 2 + 1], weights[i], P, phys, out);
          mesh.pos[i * 2] = out[0];
          mesh.pos[i * 2 + 1] = out[1];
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
function resolveLipSync(input = {}, base = {
  granularity: 0.5,
  openness: 0.5,
  closeSpeed: 0.5
}) {
  const settings = parseLipSyncSettings(input);
  return {
    granularity: settings.granularity ?? base.granularity,
    openness: settings.openness ?? base.openness,
    closeSpeed: settings.closeSpeed ?? base.closeSpeed
  };
}
var centered = (value, low, center, high) => value === 0.5 ? center : value < 0.5 ? low + (center - low) * value * 2 : center + (high - center) * (value - 0.5) * 2;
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
function sampleTrack(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length - 1;
  if (t >= keys[n][0]) return keys[n][1];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
  const tan = (j) => j <= 0 || j >= n ? 0 : (keys[j + 1][1] - keys[j - 1][1]) / (keys[j + 1][0] - keys[j - 1][0]);
  const h = t1 - t0, u = (t - t0) / h;
  const m0 = tan(i) * h, m1 = tan(i + 1) * h;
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
      const x = (t - start) / m.dur;
      const v = VOWELS[m.vowel];
      const onset = m.onset === "lips" ? 0.05 : m.onset === "consonant" ? 0.45 : 1;
      const k = x < 0.35 ? onset + (1 - onset) * (x / 0.35) : 1;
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
      const attack = Math.min(m.dur * 0.35, 0.05), x = (t - start) / attack;
      return { open: v.open * (x < 1 ? onset + (1 - onset) * x : 1), form: v.form, vowel };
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
var sstep2 = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function noise(t, seed) {
  const i = Math.floor(t), f = t - i;
  const h = (n) => {
    const x = Math.sin((n + seed * 57.3) * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const u = f * f * (3 - 2 * f);
  return (h(i) * (1 - u) + h(i + 1) * u) * 2 - 1;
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
    const x = this.breathPhase;
    if (x < 0.4) return sstep2(0, 0.4, x);
    if (x < 0.88) return 1 - sstep2(0.4, 0.88, x);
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
    const x = (b.t - b.start) / 0.17;
    if (x >= 1) {
      if (b.double) {
        b.double = false;
        b.start = b.t + 0.07;
      } else {
        b.start = b.t + 1.8 + Math.random() * 4.2;
        b.double = Math.random() < 0.18;
      }
      return 1;
    }
    return x < 0.45 ? 1 - x / 0.45 : (x - 0.45) / 0.55;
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
        for (const [id, keys2] of Object.entries(def.tracks))
          M[id] = sampleTrack(keys2, this.play.t) * (def.idle && IDLE_SCALED.test(id) ? IDLE_GAIN.amp : 1);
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
      const tilt = -T.bodyAngleZ / 10 * body.maxRoll + (legs ? legs.tilt * (1 - (legs.spine ?? 0.7)) * T.weightShift : 0);
      const time = clamp3(dt, 0, 0.05), count2 = Math.ceil(time * 240);
      for (let i = 0; i < count2; i++) {
        const h = time / count2;
        this.armVelocity += (100 * (-tilt * 0.65 - this.armFollow) - 18 * this.armVelocity) * h;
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
    const keys = ["eyeOpen", "eyeOpenL", "eyeSmileL", "eyeSmile", "mouthOpen", "mouthForm", "blush", "browY", "browAngle", "gx", "gy"];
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
    for (const key of keys) {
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
    const value = raw[key], [min, max] = CUSTOM_EXPRESSION_PARAMETER_RANGES[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(`${path}.${key}: expected a number from ${min} to ${max}`);
    }
    result[key] = value;
  }
  return result;
}
function parseCustomExpressions(input) {
  if (!Array.isArray(input) || input.length > MAX_CUSTOM_EXPRESSIONS) {
    throw new TypeError(`expected an array of up to ${MAX_CUSTOM_EXPRESSIONS} expressions`);
  }
  const names = /* @__PURE__ */ new Set();
  return Array.from(input, (entry, index) => {
    const path = `[${index}]`;
    const { name, label, eyes, blink, mouth, parameters, overlays } = plainObject(entry, path);
    if (!isCustomExpressionName(name)) throw new TypeError(`${path}.name: invalid or reserved expression ID`);
    if (names.has(name)) throw new TypeError(`${path}.name: duplicate expression ID "${name}"`);
    names.add(name);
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
      const names2 = Array.from(overlays, (value) => {
        if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
          throw new TypeError(`${path}.overlays: invalid overlay name`);
        }
        return value;
      });
      if (new Set(names2).size !== names2.length) throw new TypeError(`${path}.overlays: duplicate overlay name`);
      result.overlays = names2;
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
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error(`failed to load ${src}`));
    i.src = src;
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
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + ch];
  return a;
}
var alphaOf = (img) => channelOf(img, 3);
function cropImage(img, [x, y, w, h]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").drawImage(img, x, y, w, h, 0, 0, w, h);
  return c;
}
function deformTassel(ch, mesh) {
  const [px, py] = ch.t.pivot, d = ch.dir, P = ch.pts;
  const sstep3 = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const c1 = Math.cos(ch.phi[0]), s1 = Math.sin(ch.phi[0]);
  const c2 = Math.cos(ch.phi[1]), s2 = Math.sin(ch.phi[1]);
  const r = mesh.rest, o = mesh.pos;
  for (let i = 0; i < r.length; i += 2) {
    const vx = r[i] - px, vy = r[i + 1] - py;
    const along = vx * d[0] + vy * d[1];
    const ax = P[0][0] + vx * c1 - vy * s1, ay = P[0][1] + vx * s1 + vy * c1;
    const ux = vx - d[0] * ch.L1, uy = vy - d[1] * ch.L1;
    const bx = P[1][0] + ux * c2 - uy * s2, by = P[1][1] + ux * s2 + uy * c2;
    const w = sstep3(ch.L1 * 0.55, ch.L1 * 1.35, along);
    o[i] = ax + (bx - ax) * w;
    o[i + 1] = ay + (by - ay) * w;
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
  const base = (options.assetsBase ?? "").replace(/\/?$/, "/");
  const asset = (name, build) => {
    if (options.assets) {
      if (!options.assets[name]) throw new Error(`Missing project asset: ${name}`);
      return options.assets[name];
    }
    return `${base}${name}${build === void 0 ? "" : `?b=${build}`}`;
  };
  const meta = await loadJson(asset("layers.json"));
  const baseName = CLOTH.length ? "base_cloth" : "base";
  const names = [baseName, ...rig.hand ? ["hand"] : [], ...TASSELS.map((t) => t.name), ...CLOTH.map((c) => `cloth_${c.name}`), ...[0, 1].flatMap((i) => EYE_PARTS.map((p) => `eye${i}_${p}`)), "hairmask"];
  const imgs = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadImage(asset(`${n}.png`, meta.build))])));
  if (CLOTH.length) imgs.base = imgs.base_cloth;
  const hairMask = channelOf(imgs.hairmask, 0);
  const hairAt = (x, y) => hairMask[Math.min(IMG.h - 1, Math.max(0, Math.round(y))) * IMG.w + Math.min(IMG.w - 1, Math.max(0, Math.round(x)))] / 255;
  const R = new Renderer(canvas, { padTop: options.padTop ?? rig.view.padTop, padSide: options.padSide ?? rig.view.padSide, fit: options.fit });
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
  for (let i = 0; i < baseMesh.rest.length / 2; i++) {
    const x = baseMesh.rest[i * 2], y = baseMesh.rest[i * 2 + 1];
    baseW.push(baseWeights(x, y, hairAt(x, y)));
  }
  R.addLayer("base", imgs.base, baseMesh, { face: true });
  const eyeParts = [];
  EYES.forEach((e, i) => {
    for (const part of EYE_PARTS) {
      const n = `eye${i}_${part}`;
      const pill = rects["eye" + i + "_ball"][2] === 64 && rects["eye" + i + "_ball"][3] === 129 && rig.image.width === 1254;
      if (pill && part !== "ball") continue;
      const mesh = buildGrid(rects[n], part === "ball" ? rig.mesh.eyeBallCell : rig.mesh.eyeCell, pill ? new Uint8Array(64 * 129).fill(255) : alphaOf(imgs[n]), imgs[n].width);
      const W = [];
      for (let k = 0; k < mesh.rest.length / 2; k++) W.push(baseWeights(mesh.rest[k * 2], mesh.rest[k * 2 + 1], 0));
      const layer = R.addLayer(n, imgs[n], mesh, { eyeBall: part === "ball" ? i : void 0 });
      eyeParts.push({ e, eye: i, part, mesh, W, layer });
    }
  });
  let sprites = null;
  try {
    {
      const sheet = await loadJson(asset("sprites/sprites.json"));
      const simgs = Object.fromEntries(await Promise.all(Object.keys(sheet.layers).map(async (n) => [n, await loadImage(asset(`sprites/${n}.png`, sheet.build))])));
      sprites = createSprites(R, sheet, simgs, buildGrid, alphaOf);
    }
  } catch (err) {
    console.warn("eye / mouth sprites not loaded:", err);
  }
  CLOTH.filter((c) => !c.behind).forEach(addCloth);
  let overlays = null;
  try {
    const sheet = await loadJson(asset("overlays/overlays.json"));
    const images = Object.fromEntries(await Promise.all(sheet.overlays.map(async (item) => [item.name, await loadImage(asset(`overlays/${item.file}`))])));
    overlays = createOverlayLayers(R, sheet, images, buildGrid, alphaOf, baseWeights, rig.mesh.spriteCell, IMG.w, IMG.h, cropImage);
  } catch (err) {
    if (options.assets?.["overlays/overlays.json"]) console.warn("overlay layers not loaded:", err);
  }
  const tassels = TASSELS.map((t) => {
    const mesh = buildGrid(rects[t.name], rig.mesh.tasselCell, alphaOf(imgs[t.name]), imgs[t.name].width);
    return R.addLayer(t.name, imgs[t.name], mesh);
  });
  const handMesh = rig.hand ? buildGrid(rects.hand, rig.mesh.handCell, alphaOf(imgs.hand), imgs.hand.width) : { rest: [], pos: [] };
  const handW = [];
  for (let i = 0; i < handMesh.rest.length / 2; i++) handW.push(handWeights(handMesh.rest[i * 2], handMesh.rest[i * 2 + 1]));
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
    for (let i = 0; i < baseW.length; i++) {
      deformBase(br[i * 2], br[i * 2 + 1], baseW[i], P, phys, tmp);
      bp[i * 2] = tmp[0];
      bp[i * 2 + 1] = tmp[1];
    }
    const eyeOpenFor = (v, eye) => sprites?.eyesDrawn[eye] ? 1 : v;
    for (const ep of eyeParts) {
      const open = eyeOpenFor(ep.eye === 0 ? P.eyeROpen : P.eyeLOpen, ep.eye);
      const smile = ep.eye === 0 ? P.eyeSmile : P.eyeSmileL ?? P.eyeSmile;
      ep.layer.alpha = eyePartAlpha(ep.part, open, smile);
      const r = ep.mesh.rest, o = ep.mesh.pos;
      for (let k = 0; k < ep.W.length; k++) {
        const x = r[k * 2], y = r[k * 2 + 1];
        deformBase(x, eyePartY(ep.e, ep.part, x, y, open, smile), ep.W[k], P, phys, tmp);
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
    for (let i = 0; i < handW.length; i++) {
      deformHand(hr[i * 2], hr[i * 2 + 1], handW[i], P, HF, tmp);
      hp[i * 2] = tmp[0];
      hp[i * 2 + 1] = tmp[1];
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
    setOverlays(names2) {
      if (!customExpressions.length) {
        overlays?.set(names2);
        return;
      }
      userOverlays = [...names2];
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
      else for (let i = 0; i < Math.round(sec * fps2); i++) tick(1 / fps2);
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
var clamp5 = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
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
    for (let i = 0; i < fir.length; i++) fir[i] /= weight;
    for (let bin = 0; bin < BINS; bin++) {
      const angle = 2 * Math.PI * (FIRST_BIN + bin * BIN_HZ) / rate;
      goertzel[bin] = 2 * Math.cos(angle);
      for (let i = 0; i < ORDER; i++) {
        real[bin * ORDER + i] = Math.cos(angle * (i + 1));
        imaginary[bin * ORDER + i] = Math.sin(angle * (i + 1));
      }
    }
  }
  function decimate(samples) {
    const length = Math.min(WINDOW, Math.floor((samples.length - fir.length) / stride) + 1);
    if (length < 105) return 0;
    let mean = 0;
    const start = samples.length - fir.length - (length - 1) * stride;
    for (let i = 0; i < length; i++) {
      let value = 0;
      const offset = start + i * stride;
      for (let tap = 0; tap < fir.length; tap++) value += samples[offset + tap] * fir[tap];
      signal[i] = value;
      mean += value;
    }
    mean /= length;
    for (let i = 0; i < length; i++) signal[i] -= mean;
    return length;
  }
  function estimatePitch(samples, length) {
    const minLag = Math.max(2, Math.floor(rate / 425));
    const maxLag = Math.min(Math.floor(rate / 55), Math.floor(length * 0.52));
    let previous = 0, previousPrevious = 0, strongest = 0, lagAtPeak = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0, left = 0, right = 0;
      for (let i = lag; i < length; i++) {
        const x = samples[i], y = samples[i - lag];
        sum += x * y;
        left += x * x;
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
    for (let i = 0; i < length; i++) {
      lower += mix * (signal[i] - lower);
      raw[i] = lower;
    }
    const lowLag = estimatePitch(raw, length);
    if (periodicity < 0.66) return 0;
    return correlationAt(lowLag, length) >= 0.32 ? rate / lowLag : 0;
  }
  function correlationAt(lag, length) {
    let cross = 0, left = 0, right = 0;
    const offset = Math.ceil(lag), fraction = offset - lag;
    for (let i = offset; i < length; i++) {
      const a = signal[i - offset], b = signal[i - offset + 1];
      const x = signal[i], y = a + (b - a) * fraction;
      cross += x * y;
      left += x * x;
      right += y * y;
    }
    return cross / (Math.sqrt(left * right) || 1);
  }
  function estimateEnvelope(length) {
    if (windowLength !== length) {
      windowLength = length;
      for (let i = 0; i < length; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (length - 1));
    }
    let prior = signal[0];
    for (let i = 0; i < length; i++) {
      const value = signal[i];
      raw[i] = value * hann[i];
      emphasized[i] = (value - 0.7 * prior) * hann[i];
      prior = value;
    }
    for (let lag = 0; lag <= ORDER; lag++) {
      let sum = 0;
      for (let i = lag; i < length; i++) sum += emphasized[i] * emphasized[i - lag];
      autocorrelation[lag] = sum;
    }
    lpc.fill(0);
    let residual = autocorrelation[0] * 1.0001;
    if (residual < 1e-9) return false;
    for (let order = 1; order <= ORDER; order++) {
      let cross = autocorrelation[order];
      for (let i = 1; i < order; i++) cross += lpc[i] * autocorrelation[order - i];
      const reflection = clamp5(-cross / residual, -0.999, 0.999);
      for (let i = 1; i * 2 <= order; i++) {
        const j = order - i, left = lpc[i], right = lpc[j];
        lpc[i] = left + reflection * right;
        lpc[j] = right + reflection * left;
      }
      lpc[order] = reflection;
      residual *= 1 - reflection * reflection;
      if (order === 2 && residual < 1e-3 * autocorrelation[0]) return false;
    }
    for (let bin = 0; bin < BINS; bin++) {
      let x = 1, y = 0;
      for (let i = 0; i < ORDER; i++) {
        x += lpc[i + 1] * real[bin * ORDER + i];
        y += lpc[i + 1] * imaginary[bin * ORDER + i];
      }
      envelope[bin] = -Math.log(x * x + y * y + 1e-12);
    }
    return true;
  }
  function windowPower(multiplier, length) {
    let previous = 0, earlier = 0;
    for (let i = 0; i < length; i++) {
      const value = raw[i] + multiplier * previous - earlier;
      earlier = previous;
      previous = value;
    }
    return Math.max(0, previous * previous + earlier * earlier - multiplier * previous * earlier);
  }
  function hasVoicedHarmonics(pitch, length) {
    const lag = rate / pitch;
    const repeat = correlationAt(lag, length);
    const repeatTwice = correlationAt(2 * lag, length);
    const angle = 2 * Math.PI * pitch / rate;
    let onTotal = 0, offTotal = 0, strongest = 0, runnerUp = 0;
    let below = windowPower(2 * Math.cos(angle * 0.5), length);
    for (let multiple = 1; multiple * pitch < 2900; multiple++) {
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
      const left = envelope[bin - 1], center = envelope[bin], right = envelope[bin + 1];
      if (center <= left || center < right) continue;
      const fraction = 0.5 * (left - right) / (left - 2 * center + right);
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
      const pitch = voicedPitch(length);
      if (!pitch || !estimateEnvelope(length) || !hasVoicedHarmonics(pitch, length)) return noVowel(level);
      const scale = clamp5(1 + (pitch - 145) * 85e-5, 0.93, 1.12);
      speakerScale = speakerScale ? speakerScale + 0.06 * (scale - speakerScale) : scale;
      measureBands(length);
      return classify(level);
    }
  };
}

// packages/runtime/src/format/zip.ts
var MAX_SIZE = 64 * 1024 * 1024;
var decoder = new TextDecoder("utf-8", { fatal: true });

// src/live/face-tracker.ts
function createTrackingWorker(url = "/mediapipe/tracking-worker.js") {
  return new Worker(url);
}

// src/live/body-tracking.ts
var clamp6 = (value, min, max) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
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
  const [a, b] = [...body.shoulders].sort((a2, b2) => a2.x - b2.x), dx = (b.x - a.x) * body.aspect, dy = b.y - a.y;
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
      for (const [i, value] of [angles?.upper, angles?.bend].entries()) {
        if (value === void 0) continue;
        const c = channels[i];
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
    for (const channels of this.sides) for (const [i, c] of channels.entries()) {
      if (c.neutral === null) continue;
      const confidence = Math.exp(-Math.max(0, now - c.seen - 500) / 200);
      const delta = Math.abs(i === 0 ? angleDelta(c.value, c.neutral) : c.value - c.neutral);
      activity = Math.max(activity, confidence * (i === 0 ? smooth3(10, 30, delta) : smooth3(15, 45, delta)));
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
      for (const [i, c] of channels.entries()) {
        const visible = !!options.bodyTracking && !!options.armsTracking && c.neutral !== null && now - c.seen <= 500;
        active ||= visible;
        c.weight += ((visible ? 1 : 0) - c.weight) * fade;
        if (!visible && c.weight < 5e-3) c.weight = 0;
        if (visible) {
          const target = i === 0 ? clamp6(angleDelta(c.value, c.neutral) * (side === 0 ? 1 : -1) * gain / 45, -1, 1) : clamp6((c.value - c.neutral) * gain / 150, 0, 0.75);
          c.param += (target - c.param) * smooth4;
        }
        if (c.weight > 0) {
          const key = `${i === 0 ? "armSwing" : "elbowBend"}${imageSide}`;
          params[key] = c.param;
          weights[key] = c.weight;
        }
      }
    }
    return { active, params, weights };
  }
};

// src/live/tracking.ts
var clamp7 = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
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
    for (let i = 0; i < 3; i++) m[offset + i] /= length;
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
  const x = clamp7(angleDelta2(face.yaw, neutral?.yaw ?? 0) * gain * mirror, -30, 30);
  const y = clamp7(-angleDelta2(face.pitch, neutral?.pitch ?? 0) * gain, -30, 30);
  const z = clamp7(angleDelta2(face.roll, neutral?.roll ?? 0) * gain * mirror, -30, 30);
  const open = (side) => {
    const blink = s(`eyeBlink${side}`);
    return blink >= 0.85 ? 0 : clamp7((1 - blink) / Math.max(0.2, 1 - n(`eyeBlink${side}`)), 0, 1.25);
  };
  const smile = clamp7((mean("mouthSmileLeft", "mouthSmileRight") + mean("cheekSquintLeft", "cheekSquintRight")) * 0.3);
  return {
    angleX: x,
    angleY: y,
    angleZ: z,
    bodyAngleX: x * 0.2,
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
var $ = (s) => document.querySelector(s);
var stage = $("#stage");
var cam = $("#cam");
var mic = $("#mic");
var cal = $("#cal");
var help = $("#help");
var status = $("#status");
var meter = $("#meter b");
var fps = $("#fps");
var output = location.search === "?obs";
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
      $("#relay").textContent = count ? "\u5DF2\u8FDE\u63A5\u8F93\u51FA\u7A97\u53E3 \xD7 " + count : "\u672C\u5730\u9884\u89C8";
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
function qualityAt(i) {
  quality = i;
  globalThis.cap = [720, 1080, 0][i];
  $("#spec").textContent = "\u8C03\u6574\u4E2D";
  Array.from($("#quality").children).forEach((b, j) => pressed(b, i === j));
}
Array.from($("#quality").children).forEach((b, i) => b.onclick = () => qualityAt(i));
qualityAt(2);
function setRate(target) {
  limit = target;
  Array.from($("#rate").children).forEach((b, i) => pressed(b, limit === 30 * (i + 1)));
}
Array.from($("#rate").children).forEach((b, i) => b.onclick = () => setRate(30 * (i + 1)));
setRate(60);
for (const [name, color] of Object.entries({ "\u96FE\u84DD": "#dce8fb", "\u8584\u8377": "#d7eddb", "\u767D\u8272": "#fff", "\u6DF1\u7070": "#282c33", "\u7EFF\u5E55": "#00ff00", "\u900F\u660E": "transparent" })) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", name);
  b.title = name;
  b.style.background = color;
  if (name === "\u900F\u660E") b.className = "check";
  $("#colors").append(b);
  b.onclick = () => {
    for (const btn of $("#colors").children) pressed(btn, btn === b);
    stage.style.background = color;
    stage.classList.toggle("check", name === "\u900F\u660E" && !output);
    $("#label").textContent = name;
  };
  if (name === "\u96FE\u84DD" && !output) b.click();
}
$("#full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
onkeydown = (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || output) return;
  if (e.code === "KeyF") $("#full").click();
  if (e.code === "KeyC") cal.click();
};
$("#obs").onclick = async () => {
  const link = location.origin + "/?obs";
  try {
    await navigator.clipboard.writeText(link);
    note("\u94FE\u63A5\u5DF2\u590D\u5236\u3002\u8BF7\u5728 OBS \u6DFB\u52A0\u6D4F\u89C8\u5668\u6E90\u5E76\u7C98\u8D34\uFF0C\u4F7F\u7528\u65F6\u4FDD\u6301\u6B64\u9875\u6253\u5F00\u3002", 8e3);
  } catch {
    prompt("OBS \u6D4F\u89C8\u5668\u6E90", link);
  }
};
async function devices() {
  const list = await navigator.mediaDevices?.enumerateDevices().catch(() => []) || [];
  for (const [sel, kind] of [["#device", "videoinput"], ["#audio", "audioinput"]]) {
    const el = $(sel), v = el.value;
    el.length = 1;
    for (const d of list) if (d.kind === kind && d.deviceId && d.deviceId !== "default") el.add(new Option(d.label || "\u8BBE\u5907 " + el.length, d.deviceId));
    el.value = v;
    if (el.selectedIndex < 0) el.selectedIndex = 0;
  }
}
var problems = { cameraBlocked: "\u6D4F\u89C8\u5668\u6CA1\u6709\u6444\u50CF\u5934\u6743\u9650\uFF0C\u8BF7\u5141\u8BB8\u540E\u91CD\u8BD5\u3002", cameraUnavailable: "\u6444\u50CF\u5934\u65E0\u6CD5\u542F\u52A8\uFF0C\u8BF7\u68C0\u67E5\u8BBE\u5907\u6216\u5207\u6362\u6444\u50CF\u5934\u3002", modelError: "\u9762\u6355\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u7528 Chrome \u91CD\u65B0\u6253\u5F00\u3002", micBlocked: "\u6D4F\u89C8\u5668\u6CA1\u6709\u9EA6\u514B\u98CE\u6743\u9650\uFF0C\u8BF7\u5141\u8BB8\u540E\u91CD\u8BD5\u3002", micUnavailable: "\u9EA6\u514B\u98CE\u672A\u8FDE\u63A5\u6216\u65E0\u6CD5\u4F7F\u7528\uFF0C\u8BF7\u68C0\u67E5\u8F93\u5165\u8BBE\u5907\u3002" };
var camera = new CameraCapture($("video"), (r, now) => {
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
  $("#gainrow").hidden = s !== "micOn";
  pressed(mic, s === "micStarting" || s === "micOn");
  if (s === "micOn") devices();
  if (problems[s]) note(problems[s], 9e3);
});
cam.onclick = () => {
  noticeUntil = 0;
  if (["starting", "running"].includes(camState)) camera.stop();
  else camera.start($("#device").value);
};
mic.onclick = () => {
  noticeUntil = 0;
  if (["micStarting", "micOn"].includes(micState)) voice.stop();
  else voice.start($("#audio").value);
};
$("#device").onchange = (e) => {
  if (camState === "running") camera.start(e.target.value);
};
$("#audio").onchange = (e) => {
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
function update(now, paint = true) {
  if (!av || now < next - 1) return;
  const dt = Math.min(0.08, Math.max(1e-3, (now - last) / 1e3));
  last = now;
  const interval = 1e3 / limit;
  next = next && now - next < interval ? next + interval : now + interval;
  if (output) {
    if (remote && now - lastPacket < 750) {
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
    const r = pose.sample(now, dt, { mirror: true, sensitivity: 1.16, smoothing: 0.22 });
    const usingMic = micState === "micOn", v = usingMic ? voice.sample(+$("#gain").value, now, true) : null;
    av.setAutoIdle(!r.tracking);
    av.setAutoMotion(!r.tracking && !usingMic);
    if (usingMic) r.params.mouthOpen = 0;
    av.setParameters(r.params, r.weight);
    av.setSpeaking(!!v?.speaking);
    av.setVoiceLevel(v?.level || 0);
    if (v?.vowel) av.setVoiceVowel(v.vowel, v.confidence);
    else if (!usingMic) av.setVoiceVowel(null);
    if (now - lastUI > 75) {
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
  if (paint) {
    av.advance(dt, 1 / dt);
    frameCount++;
    const c = $("canvas"), res = c.width + " \xD7 " + c.height;
    if ($("#spec").textContent !== res) $("#spec").textContent = res;
  } else av.advanceParameters(dt);
  if (!output && count && ws.readyState === 1 && ws.bufferedAmount < 12e3) ws.send(JSON.stringify({ q: quality, rate: limit, p: av.getParameters() }));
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
  const rig = await (await fetch("/rig.json")).json();
  rig.mesh.baseCell = 16;
  rig.mesh.fine.cell = 8;
  rig.mesh.eyeCell = 3;
  rig.strands = rig.strands.filter((_, i) => ![0, 4, 7].includes(i));
  av = await createMeshAvatar($("canvas"), { rig, assetsBase: "/built/", manual: true, fit: "contain", preserveMouthForm: false });
  cam.disabled = mic.disabled = false;
  statsAt = performance.now();
  requestAnimationFrame(frame);
  if (!output) {
    const timer = new Worker("/clock.js");
    timer.onmessage = () => {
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
$("#gain").oninput = (e) => $("output").textContent = Number(e.target.value).toFixed(2) + "\xD7";
