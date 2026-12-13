// Quantum Hop engine: original lane-hopping game, canvas 2D, no external assets.
export type LaneType = "safe" | "road" | "river" | "rug" | "wall" | "portal";
type Item = { x: number; w: number; id: number };
type Lane = { type: LaneType; dir: number; speed: number; items: Item[]; blocks: number[]; seed: number };
export type Stats = { score: number; rugs: number; rides: number; portals: number };
export type GameEvents = { onScore?: (s: Stats) => void; onDeath?: (s: Stats, reason: string) => void; onPortal?: () => void; sound?: (k: string) => void };

export const COLS = 9;
const SPAN = COLS + 6;
const FROG = [
  ".DD....DD.",
  "DOOD..DOOD",
  "OPPOGGOPPO",
  "DOODGGDOOD",
  "GGGGGGGGGG",
  "GHGGGGGGHG",
  "GLLLLLLLLG",
  "GGLLLLLLGG",
  "DGGGGGGGGD",
  ".DD....DD.",
];
const PAL: Record<string, string> = { D: "#2f5a0c", G: "#6b9b1e", H: "#86b52a", O: "#f0a020", P: "#0f8a55", L: "#d9692a" };

let uid = 1;
function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

export class Game {
  ctx: CanvasRenderingContext2D; cv: HTMLCanvasElement; ev: GameEvents;
  lanes = new Map<number, Lane>();
  fx = 4; fy = 0; hopT = 1; hopFrom = { x: 4, y: 0 }; dead = false; deathReason = ""; deathT = 0;
  cam = -3; stats: Stats = { score: 0, rugs: 0, rides: 0, portals: 0 };
  lastHop = 0; time = 0; onRug = false; rugYanked = false; rideId = 0; glitch = 0; started = false;
  demo: boolean; aiT = 0; rafId = 0; last = 0; T = 40; W = 360; H = 560; queue: [number, number][] = [];
  floatTexts: { x: number; y: number; t: number; s: string; c: string }[] = [];
  constructor(cv: HTMLCanvasElement, ev: GameEvents = {}, demo = false) {
    this.cv = cv; this.ctx = cv.getContext("2d")!; this.ev = ev; this.demo = demo; this.resize(); this.reset();
  }
  reset() {
    this.lanes.clear(); this.fx = 4; this.fy = 0; this.hopT = 1; this.hopFrom = { x: 4, y: 0 }; this.dead = false; this.deathReason = "";
    this.cam = -3; this.stats = { score: 0, rugs: 0, rides: 0, portals: 0 }; this.time = 0; this.lastHop = 0; this.onRug = false; this.rugYanked = false; this.rideId = 0; this.glitch = 0; this.queue = []; this.floatTexts = [];
    this.started = false;
  }
  resize() {
    const r = this.cv.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = Math.max(240, r.width); this.T = Math.floor(this.W / COLS); this.H = Math.max(300, r.height);
    this.cv.width = Math.floor(this.W * dpr); this.cv.height = Math.floor(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.ctx.imageSmoothingEnabled = false;
  }
  diff(row: number) { return Math.min(1, row / 220); }
  lane(row: number): Lane {
    let l = this.lanes.get(row); if (l) return l;
    const r = rng(row * 7919 + 17); const d = this.diff(row);
    let type: LaneType = "safe";
    if (row > 0 && row % 10 === 0) type = "portal";
    else if (row > 2) {
      const prev = this.lanes.get(row - 1)?.type;
      const roll = r();
      if (prev && prev !== "safe" && prev !== "portal" && prev !== "wall" && r() < 0.45) type = prev;
      else type = roll < 0.2 - d * 0.1 ? "safe" : roll < 0.5 ? "road" : roll < 0.7 ? "river" : roll < 0.85 ? "rug" : prev === "wall" ? "road" : "wall";
      if (row < 6 && type !== "road" && type !== "safe") type = "road";
    }
    const dir = r() < 0.5 ? -1 : 1; let speed = 0; const items: Item[] = []; const blocks: number[] = [];
    const add = (count: number, wmin: number, wmax: number) => {
      const gap = SPAN / count;
      for (let i = 0; i < count; i++) items.push({ x: -3 + i * gap + r() * gap * 0.4, w: wmin + Math.floor(r() * (wmax - wmin + 1)), id: uid++ });
    };
    if (type === "road") { speed = 1.2 + r() * 1.3 + d * 2.4; add(2 + Math.floor(r() * 2 + d * 1.6), 1, 2); }
    if (type === "wall") { speed = 0.6 + r() * 0.6 + d * 1.0; add(2, 3, 3 + (d > 0.5 ? 1 : 0)); }
    if (type === "river") { speed = 0.9 + r() * 1.1 + d * 1.6; add(3, 3 - (d > 0.6 ? 1 : 0), 3); }
    if (type === "rug") { speed = 2.6 + r() * 1.4 + d * 2; add(2, 2, 3); }
    if (type === "safe" && row > 1) { for (let c = 0; c < COLS; c++) if (r() < 0.16 && c !== 4) blocks.push(c); }
    l = { type, dir, speed, items, blocks, seed: row };
    this.lanes.set(row, l);
    for (const k of this.lanes.keys()) if (k < row - 30) this.lanes.delete(k);
    return l;
  }
  input(dx: number, dy: number) {
    if (this.dead) return;
    this.started = true;
    if (this.hopT < 1) { if (this.queue.length < 2) this.queue.push([dx, dy]); return; }
    this.hop(dx, dy);
  }
  hop(dx: number, dy: number) {
    const nx = Math.round(this.fx) + dx, ny = this.fy + dy;
    if (nx < 0 || nx >= COLS || ny < Math.floor(this.cam) - 1) return;
    const tl = this.lane(ny); if (tl.type === "safe" && tl.blocks.includes(nx)) return;
    const cur = this.lane(this.fy);
    if (cur.type === "rug" && this.rugYanked) { this.stats.rugs++; this.float("RUG SURVIVED", "#ff7a3d"); this.ev.sound?.("rug"); }
    this.rugYanked = false;
    this.hopFrom = { x: this.fx, y: this.fy }; this.fx = nx; this.fy = ny; this.hopT = 0; this.lastHop = this.time;
    this.ev.sound?.("hop");
    if (ny > this.stats.score) {
      this.stats.score = ny;
      if (tl.type === "portal") { this.stats.portals++; this.glitch = 0.7; this.ev.onPortal?.(); this.float("QUANTUM PORTAL", "#b366ff"); this.ev.sound?.("portal"); }
      this.ev.onScore?.({ ...this.stats });
    }
  }
  float(s: string, c: string) { this.floatTexts.push({ x: this.fx, y: this.fy, t: 0, s, c }); }
  die(reason: string) {
    if (this.dead) return; this.dead = true; this.deathReason = reason; this.deathT = 0; this.ev.sound?.("die");
    this.ev.onDeath?.({ ...this.stats }, reason);
  }
  itemAt(l: Lane, x: number, pad = 0.18): Item | undefined {
    for (const it of l.items) { let a = it.x; if (x + 1 - pad > a && x + pad < a + it.w) return it; }
    return undefined;
  }
  step(dt: number) {
    this.time += dt;
    const top = Math.floor(this.cam + this.H / this.T) + 3;
    for (let row = Math.floor(this.cam) - 2; row <= top; row++) {
      const l = this.lane(row);
      for (const it of l.items) { it.x += l.dir * l.speed * dt; if (l.dir > 0 && it.x > COLS + 3) it.x -= SPAN; if (l.dir < 0 && it.x + it.w < -3) it.x += SPAN; }
    }
    if (this.hopT < 1) { this.hopT = Math.min(1, this.hopT + dt / 0.11); if (this.hopT >= 1 && this.queue.length) { const q = this.queue.shift()!; this.hop(q[0], q[1]); } }
    this.glitch = Math.max(0, this.glitch - dt);
    for (const f of this.floatTexts) f.t += dt; this.floatTexts = this.floatTexts.filter(f => f.t < 1.2);
    if (this.dead) { this.deathT += dt; return; }
    // camera: follow and creep forward once started
    const target = this.fy - 3; if (target > this.cam) this.cam += (target - this.cam) * Math.min(1, dt * 4);
    if (this.started) this.cam += (0.22 + this.diff(this.fy) * 0.55) * dt;
    if (this.hopT < 1) return;
    const l = this.lane(this.fy);
    if (l.type === "road" && this.itemAt(l, this.fx)) return this.die("Liquidated by a red candle");
    if (l.type === "wall" && this.itemAt(l, this.fx, 0.1)) return this.die("Smashed into a sell wall");
    if (l.type === "river") {
      const it = this.itemAt(l, this.fx, 0.35);
      if (!it) return this.die("Sank in the red chart");
      if (it.id !== this.rideId) { this.rideId = it.id; this.stats.rides++; this.ev.sound?.("ride"); }
      this.fx += l.dir * l.speed * dt;
    } else this.rideId = 0;
    if (l.type === "rug") { const it = this.itemAt(l, this.fx, 0.3); if (it) { this.fx += l.dir * l.speed * dt; this.rugYanked = true; } }
    if (this.fx < -0.45 || this.fx > COLS - 0.55) return this.die(l.type === "rug" ? "Got rugged off the chart" : "Drifted off the chart");
    if (this.fy < this.cam - 0.6) return this.die("The bear caught you");
  }
  ai(dt: number) {
    this.aiT -= dt; if (this.aiT > 0 || this.dead || this.hopT < 1) return; this.aiT = 0.18 + Math.random() * 0.2;
    const safeAt = (x: number, y: number) => { const l = this.lane(y); if (l.type === "safe") return !l.blocks.includes(x); if (l.type === "portal") return true;
      const fut = (it: Item) => ({ ...it, x: it.x + l.dir * l.speed * 0.2 });
      const hit = l.items.map(fut).find(it => x + 0.9 > it.x && x + 0.1 < it.x + it.w);
      return l.type === "river" ? !!hit : l.type === "rug" ? true : !hit; };
    const x = Math.round(this.fx);
    if (safeAt(x, this.fy + 1)) return this.input(0, 1);
    const cur = this.lane(this.fy);
    if (cur.type === "river" || cur.type === "rug") { const side = x < 4 ? 1 : -1; if (safeAt(x + side, this.fy)) return this.input(side, 0); }
    if (Math.random() < 0.3) { const s = Math.random() < 0.5 ? -1 : 1; if (x + s >= 0 && x + s < COLS && safeAt(x + s, this.fy)) this.input(s, 0); }
  }
  // ---------- rendering ----------
  sy(row: number) { return this.H - (row - this.cam + 1) * this.T; }
  draw() {
    const { ctx, T, W, H } = this; ctx.save();
    ctx.fillStyle = "#07060d"; ctx.fillRect(0, 0, W, H);
    const shake = this.glitch > 0 ? (Math.random() - 0.5) * 6 * this.glitch : 0; ctx.translate(shake, 0);
    const bottom = Math.floor(this.cam) - 1, top = Math.floor(this.cam + H / T) + 2;
    for (let row = bottom; row <= top; row++) this.drawLane(row);
    // frog
    const k = this.hopT, ease = k < 1 ? 1 - (1 - k) * (1 - k) : 1;
    const fxp = this.hopFrom.x + (this.fx - this.hopFrom.x) * (this.hopT < 1 ? ease : 1);
    const fyp = this.hopFrom.y + (this.fy - this.hopFrom.y) * (this.hopT < 1 ? ease : 1);
    const lift = this.hopT < 1 ? Math.sin(k * Math.PI) * T * 0.25 : 0;
    if (!this.dead || Math.floor(this.deathT * 10) % 2 === 0) this.drawFrog(fxp * T, this.sy(fyp) - lift, this.dead);
    for (const f of this.floatTexts) { ctx.globalAlpha = 1 - f.t / 1.2; ctx.fillStyle = f.c; ctx.font = "bold " + Math.round(T * 0.36) + "px ui-monospace,monospace"; ctx.textAlign = "center"; ctx.fillText(f.s, Math.min(W - 70, Math.max(70, f.x * T + T / 2)), this.sy(f.y) - f.t * T); ctx.globalAlpha = 1; }
    if (this.glitch > 0) this.drawGlitch();
    ctx.restore();
    // vignette + scanlines
    ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  }
  drawLane(row: number) {
    const { ctx, T, W } = this; const l = this.lane(row); const y = this.sy(row); const t = this.time;
    const bg: Record<LaneType, string> = { safe: "#0f2a14", road: "#14101f", river: "#2a0811", rug: "#1b0f2a", wall: "#160d14", portal: "#1a0b33" };
    ctx.fillStyle = bg[l.type]; ctx.fillRect(0, y, W, T);
    if (l.type === "safe") { ctx.fillStyle = "#143a1b"; for (let c = 0; c < COLS; c++) if ((c + row) % 2 === 0) ctx.fillRect(c * T, y, T, T);
      for (const c of l.blocks) this.drawBag(c * T, y); }
    if (l.type === "road") { ctx.fillStyle = "rgba(179,102,255,.25)"; for (let c = 0; c < COLS; c += 2) ctx.fillRect(c * T + T * 0.2, y + T - 2, T * 0.6, 2);
      for (const it of l.items) this.drawCandle(it.x * T, y, it.w * T, false); }
    if (l.type === "wall") for (const it of l.items) this.drawWall(it.x * T, y, it.w * T);
    if (l.type === "river") {
      ctx.strokeStyle = "rgba(255,60,90,.55)"; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= W; x += T / 3) { const v = Math.sin((x / T) * 1.7 + t * 2 * l.dir + row) * 0.25 + Math.sin((x / T) * 3.1 + row) * 0.12; ctx.lineTo(x, y + T / 2 + v * T); }
      ctx.stroke();
      for (const it of l.items) this.drawCandle(it.x * T, y, it.w * T, true);
    }
    if (l.type === "rug") { for (const it of l.items) this.drawRug(it.x * T, y, it.w * T, l.dir); }
    if (l.type === "portal") {
      for (let c = 0; c < COLS * 3; c++) { const a = (Math.sin(t * 4 + c * 1.3 + row) + 1) / 2; ctx.fillStyle = "rgba(" + (c % 2 ? "179,102,255," : "57,255,136,") + (0.15 + a * 0.5) + ")"; ctx.fillRect(c * T / 3, y + ((c * 7) % 3) * T / 3, T / 3 - 1, T / 3 - 1); }
      ctx.fillStyle = "#e9e6ff"; ctx.font = "bold " + Math.round(T * 0.3) + "px ui-monospace,monospace"; ctx.textAlign = "center"; ctx.fillText("QUANTUM PORTAL · " + row, W / 2, y + T * 0.62);
    }
  }
  drawCandle(x: number, y: number, w: number, green: boolean) {
    const { ctx, T } = this; const body = green ? "#39ff88" : "#ff3d64"; const dark = green ? "#14a050" : "#9e1631";
    ctx.fillStyle = dark; ctx.fillRect(x - T * 0.15, y + T * 0.46, w + T * 0.3, T * 0.08);
    ctx.fillStyle = body; ctx.fillRect(x + 2, y + T * 0.2, w - 4, T * 0.6);
    ctx.fillStyle = dark; ctx.fillRect(x + 2, y + T * 0.72, w - 4, T * 0.08);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x + 4, y + T * 0.24, w - 8, T * 0.08);
    if (green) { ctx.shadowColor = body; ctx.shadowBlur = 8; ctx.fillStyle = "rgba(57,255,136,.15)"; ctx.fillRect(x, y + T * 0.18, w, T * 0.64); ctx.shadowBlur = 0; }
  }
  drawWall(x: number, y: number, w: number) {
    const { ctx, T } = this;
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#c21d43" : "#ff3d64"; const ww = w * (1 - i * 0.12); ctx.fillRect(x + (w - ww) / 2, y + 3 + i * (T - 6) / 4, ww, (T - 6) / 4 - 1); }
    ctx.fillStyle = "#fff"; ctx.font = "bold " + Math.round(T * 0.3) + "px ui-monospace,monospace"; ctx.textAlign = "center"; ctx.fillText("SELL", x + w / 2, y + T * 0.62);
  }
  drawRug(x: number, y: number, w: number, dir: number) {
    const { ctx, T } = this; ctx.fillStyle = "#7a1fa0"; ctx.fillRect(x, y + T * 0.15, w, T * 0.7);
    const stripes = ["#ff7a3d", "#ffd84d", "#b366ff"];
    for (let i = 0; i < w / (T / 4); i++) { ctx.fillStyle = stripes[i % 3]; ctx.fillRect(x + i * T / 4 + 2, y + T * 0.25, T / 8, T * 0.5); }
    ctx.fillStyle = "#ffd84d"; for (let i = 0; i < 4; i++) ctx.fillRect(dir > 0 ? x - 4 : x + w, y + T * 0.2 + i * T * 0.17, 4, 3);
    ctx.fillStyle = "#fff"; ctx.font = "bold " + Math.round(T * 0.22) + "px ui-monospace,monospace"; ctx.textAlign = "center"; ctx.fillText("RUG", x + w / 2, y + T * 0.58);
  }
  drawBag(x: number, y: number) {
    const { ctx, T } = this; const p = T / 8;
    ctx.fillStyle = "#3a2a10"; ctx.fillRect(x + p * 2, y + p * 3, p * 4, p * 4); ctx.fillStyle = "#c79a3a"; ctx.fillRect(x + p * 2, y + p * 3, p * 4, p * 3);
    ctx.fillStyle = "#8a6420"; ctx.fillRect(x + p * 3, y + p * 2, p * 2, p); ctx.fillStyle = "#39ff88"; ctx.fillRect(x + p * 3.5, y + p * 4, p, p * 1.5);
  }
  drawFrog(x: number, y: number, dead: boolean) {
    const { ctx, T } = this; const s = T * 0.84 / 10; const ox = x + T * 0.08, oy = y + T * 0.08;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(ox + s, oy + s * 9.5, s * 8, s * 0.8);
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const ch = FROG[r][c]; if (ch === ".") continue; ctx.fillStyle = dead && ch === "G" ? "#5a5a5a" : PAL[ch]; ctx.fillRect(ox + c * s, oy + r * s, Math.ceil(s), Math.ceil(s)); }
  }
  drawGlitch() {
    const { ctx, W, H } = this; const g = this.glitch;
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? "rgba(179,102,255," + 0.5 * g + ")" : "rgba(57,255,136," + 0.5 * g + ")"; ctx.fillRect(Math.random() * W, Math.random() * H, Math.random() * 80 + 10, Math.random() * 8 + 2); }
    ctx.fillStyle = "rgba(179,102,255," + 0.18 * g + ")"; ctx.fillRect(0, 0, W, H);
  }
  start() { const loop = (ts: number) => { const dt = Math.min(0.05, this.last ? (ts - this.last) / 1000 : 0.016); this.last = ts; if (this.demo) { this.ai(dt); if (this.dead && this.deathT > 1.6) this.reset(); } this.step(dt); this.draw(); this.rafId = requestAnimationFrame(loop); }; this.rafId = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.rafId); }
}

export function makeSound() {
  let ac: AudioContext | null = null;
  return (k: string) => {
    try {
      ac = ac || new AudioContext(); const o = ac.createOscillator(); const g = ac.createGain(); o.connect(g); g.connect(ac.destination);
      const m: Record<string, [number, number, OscillatorType]> = { hop: [520, 0.05, "square"], ride: [780, 0.06, "triangle"], portal: [220, 0.35, "sawtooth"], rug: [330, 0.15, "square"], die: [110, 0.4, "sawtooth"] };
      const [f, d, type] = m[k] || [440, 0.05, "square"]; o.type = type; o.frequency.setValueAtTime(f, ac.currentTime);
      if (k === "portal") o.frequency.exponentialRampToValueAtTime(880, ac.currentTime + d);
      if (k === "die") o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + d);
      g.gain.setValueAtTime(0.06, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.start(); o.stop(ac.currentTime + d);
    } catch {}
  };
}
