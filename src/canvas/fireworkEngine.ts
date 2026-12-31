export type FireworkShellType =
  | 'brocade_gold'
  | 'prism_chrysanthemum'
  | 'palm_wiggle'
  | 'crimson_heart'
  | 'silver_strobe'
  | 'golden_willow';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  shellType: FireworkShellType;
  scale: number;
  wobblePhase: number;
  wobbleFreq: number;
  trailX: number[];
  trailY: number[];
  glowColor: string;
}

interface PendingLaunch {
  delaySec: number;
  nx: number;
  shellType?: FireworkShellType;
  scale?: number;
}

interface BurstFlash {
  x: number;
  y: number;
  age: number;
  life: number;
  maxRadius: number;
  coreColor: string;
  glowColor: string;
}

interface FireworkSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  tipColor: string;
  drag: number;
  gravity: number;
  strobe: boolean;
  wiggleAmp: number;
  wiggleFreq: number;
  wigglePhase: number;
  trailLen: number;
  trailCount: number;
  trailHead: number;
  tx: Float32Array;
  ty: Float32Array;
}

const SPARK_POOL_SIZE = 1800;
const MAX_TRAIL_POINTS = 18;

const SHELL_ROTATION: FireworkShellType[] = [
  'brocade_gold',
  'prism_chrysanthemum',
  'palm_wiggle',
  'crimson_heart',
  'silver_strobe',
  'golden_willow',
];

export interface FireworkCallbacks {
  onLaunch?: () => void;
  onBurst?: (intensity: number) => void;
}

/**
 * Photographic multi-shell firework engine modeled directly on the 6 reference GIFs:
 * - Launches from the distant lake shoreline with sleek wobbly golden comet ribbons
 * - Fires multi-rocket salvos & overlapping bursts across the midnight sky
 * - Renders long, luminous, tapered gradient light streaks (long-exposure firework look)
 * - Includes golden brocade chrysanthemums, prism neon chrysanthemums, palm fronds
 *   with crimson tips + swimming wiggle sparks, radiant crimson hearts, silver strobes,
 *   weeping golden willows, and soft open-water lake reflections
 * - Displays "Happy New Year" only when `wishAlpha > 0` (final seconds before ending)
 */
export class FireworkEngine {
  private width = 1280;
  private height = 720;
  private horizonY = 590;
  private lakeTopY = 602;

  private rockets: Rocket[] = [];
  private pendingLaunches: PendingLaunch[] = [];
  private flashes: BurstFlash[] = [];
  private sparks: FireworkSpark[] = [];
  private sparkCursor = 0;

  private active = false;
  private salvoTimer = 0;
  private elapsedSec = 0;
  private shellCounter = 0;
  private callbacks: FireworkCallbacks;

  constructor(callbacks: FireworkCallbacks = {}) {
    this.callbacks = callbacks;
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        age: 0,
        life: 1,
        size: 2,
        color: '#FFD98E',
        tipColor: '#FFFDF5',
        drag: 0.96,
        gravity: 54,
        strobe: false,
        wiggleAmp: 0,
        wiggleFreq: 0,
        wigglePhase: 0,
        trailLen: MAX_TRAIL_POINTS,
        trailCount: 0,
        trailHead: 0,
        tx: new Float32Array(MAX_TRAIL_POINTS),
        ty: new Float32Array(MAX_TRAIL_POINTS),
      });
    }
  }

  public setCallbacks(callbacks: FireworkCallbacks): void {
    this.callbacks = callbacks;
  }

  public resize(width: number, height: number, horizonY?: number, lakeTopY?: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.horizonY = horizonY ?? this.height * 0.822;
    this.lakeTopY = lakeTopY ?? this.horizonY + this.height * 0.015;
  }

  public start(): void {
    this.active = true;
    this.elapsedSec = 0;
    this.pendingLaunches = [];
    this.salvoTimer = 1.6;

    // Opening multi-firework sky: lush blooms already unfolding + staggered rockets rising from shoreline
    this.explode(this.width * 0.28, this.height * 0.30, 'brocade_gold', 1.12);
    this.explode(this.width * 0.72, this.height * 0.28, 'prism_chrysanthemum', 1.08);
    this.launchRocket(0.45, 'crimson_heart', 1.08);
    this.pendingLaunches.push(
      { delaySec: 0.25, nx: 0.65, shellType: 'palm_wiggle', scale: 1.08 },
      { delaySec: 0.52, nx: 0.24, shellType: 'silver_strobe', scale: 1.02 },
    );
  }

  public stopSpawning(): void {
    this.active = false;
    this.pendingLaunches = [];
  }

  public reset(): void {
    this.active = false;
    this.rockets = [];
    this.pendingLaunches = [];
    this.flashes = [];
    this.elapsedSec = 0;
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      this.sparks[i].active = false;
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public burstAt(x: number, y: number): void {
    const clampedY = Math.min(this.horizonY - 75, Math.max(65, y));
    const shell = SHELL_ROTATION[this.shellCounter % SHELL_ROTATION.length];
    this.shellCounter += 1;
    this.explode(x, clampedY, shell, 1.08);
  }

  private pickNextShell(): FireworkShellType {
    const roll = Math.random();
    if (roll < 0.24) return 'brocade_gold';
    if (roll < 0.44) return 'prism_chrysanthemum';
    if (roll < 0.62) return 'palm_wiggle';
    if (roll < 0.76) return 'crimson_heart';
    if (roll < 0.89) return 'silver_strobe';
    return 'golden_willow';
  }

  private scheduleMultiSalvo(isFinale: boolean): void {
    const count = isFinale
      ? 3 + (Math.random() > 0.5 ? 1 : 0) // 3-4 simultaneous finale rockets
      : 2 + (Math.random() > 0.42 ? 1 : 0); // 2-3 simultaneous rockets across the sky

    const margin = 0.16;
    const span = 1 - margin * 2;
    const bandW = span / count;

    for (let i = 0; i < count; i++) {
      const nx = margin + bandW * (i + 0.18 + Math.random() * 0.64);
      const delaySec = i === 0 ? 0 : i * (0.16 + Math.random() * 0.24);
      const shellType = this.pickNextShell();
      const scale = isFinale ? 1.04 + Math.random() * 0.26 : 0.96 + Math.random() * 0.24;
      if (delaySec === 0) {
        this.launchRocket(nx, shellType, scale);
      } else {
        this.pendingLaunches.push({ delaySec, nx, shellType, scale });
      }
    }
  }

  private launchRocket(
    normalizedX?: number,
    explicitShell?: FireworkShellType,
    scale = 1,
  ): void {
    const nx = normalizedX ?? 0.18 + Math.random() * 0.64;
    const x = this.width * nx;
    const y = this.horizonY + 2;
    const targetY = this.height * (0.17 + Math.random() * 0.26);
    const travel = Math.max(120, y - targetY);
    const gravity = 290;
    const vy = -Math.sqrt(2 * gravity * travel) * (0.97 + Math.random() * 0.08);
    const vx = (Math.random() - 0.5) * 30;
    const shellType = explicitShell ?? this.pickNextShell();

    const glowColor =
      shellType === 'prism_chrysanthemum'
        ? '#BCEEFF'
        : shellType === 'crimson_heart'
          ? '#FFA0B0'
          : shellType === 'silver_strobe'
            ? '#E6F2FF'
            : '#FFCE75';

    this.rockets.push({
      x,
      y,
      vx,
      vy,
      targetY,
      shellType,
      scale,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleFreq: 12 + Math.random() * 6,
      trailX: [x],
      trailY: [y],
      glowColor,
    });

    this.flashes.push({
      x,
      y: this.horizonY - 2,
      age: 0,
      life: 0.28,
      maxRadius: 24,
      coreColor: '#FFF7E0',
      glowColor: 'rgba(255, 200, 115, 0.45)',
    });

    this.callbacks.onLaunch?.();
  }

  private spawnSpark(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    tipColor?: string;
    life: number;
    size: number;
    drag: number;
    gravity: number;
    strobe?: boolean;
    wiggleAmp?: number;
    wiggleFreq?: number;
    trailLen?: number;
  }): void {
    const p = this.sparks[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % SPARK_POOL_SIZE;
    p.active = true;
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.age = 0;
    p.life = opts.life;
    p.size = opts.size;
    p.color = opts.color;
    p.tipColor = opts.tipColor ?? '#FFFDF7';
    p.drag = opts.drag;
    p.gravity = opts.gravity;
    p.strobe = opts.strobe ?? false;
    p.wiggleAmp = opts.wiggleAmp ?? 0;
    p.wiggleFreq = opts.wiggleFreq ?? 0;
    p.wigglePhase = Math.random() * Math.PI * 2;
    p.trailLen = Math.min(MAX_TRAIL_POINTS, Math.max(4, opts.trailLen ?? 15));
    p.trailCount = 1;
    p.trailHead = 0;
    p.tx[0] = opts.x;
    p.ty[0] = opts.y;
  }

  private explode(x: number, y: number, shellType: FireworkShellType, scale = 1): void {
    this.callbacks.onBurst?.(scale);

    const isNarrow = this.width < 640;
    // Generous, sweeping realistic burst radii matching the 6 reference GIFs
    const speedBase = (isNarrow ? 195 : 295) * scale;

    const flashMeta: Record<FireworkShellType, { glow: string; r: number }> = {
      brocade_gold: { glow: 'rgba(255, 192, 92, 0.56)', r: 185 * scale },
      prism_chrysanthemum: { glow: 'rgba(148, 208, 255, 0.52)', r: 190 * scale },
      palm_wiggle: { glow: 'rgba(255, 158, 72, 0.56)', r: 180 * scale },
      crimson_heart: { glow: 'rgba(255, 96, 128, 0.54)', r: 175 * scale },
      silver_strobe: { glow: 'rgba(218, 238, 255, 0.58)', r: 190 * scale },
      golden_willow: { glow: 'rgba(255, 210, 126, 0.5)', r: 175 * scale },
    };

    this.flashes.push({
      x,
      y,
      age: 0,
      life: 0.85,
      maxRadius: flashMeta[shellType].r,
      coreColor: '#FFFFFF',
      glowColor: flashMeta[shellType].glow,
    });

    if (shellType === 'crimson_heart') {
      // GIF 1 & 5: Radiant glowing crimson-pink heart with dense inner rays streaming from core
      const outlineCount = 68;
      for (let i = 0; i < outlineCount; i++) {
        const t = (Math.PI * 2 * i) / outlineCount;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const mult = speedBase / 16.2;
        this.spawnSpark({
          x,
          y,
          vx: hx * mult,
          vy: hy * mult,
          color: i % 3 === 0 ? '#FFB8C8' : '#FF5476',
          tipColor: '#FFF5F7',
          life: 1.7 + Math.random() * 0.45,
          size: 2.3,
          drag: 0.946,
          gravity: 34,
          strobe: i % 3 === 0,
          trailLen: 16,
        });
      }
      // Inner streaming rays filling out the luminous heart silhouette
      for (let i = 0; i < 34; i++) {
        const t = (Math.PI * 2 * i) / 34 + Math.random() * 0.08;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const mult = (speedBase / 16.2) * (0.4 + Math.random() * 0.44);
        this.spawnSpark({
          x,
          y,
          vx: hx * mult,
          vy: hy * mult,
          color: '#FF8DA6',
          tipColor: '#FFFFFF',
          life: 1.2 + Math.random() * 0.35,
          size: 1.85,
          drag: 0.942,
          gravity: 26,
          trailLen: 14,
        });
      }
      return;
    }

    if (shellType === 'palm_wiggle') {
      // GIF 2: Long sweeping golden palm fronds with fiery red tips + wavy swimming silver-gold fish sparks
      const fronds = 18;
      for (let f = 0; f < fronds; f++) {
        const angle = (Math.PI * 2 * f) / fronds + (Math.random() - 0.5) * 0.14;
        const frondSpeed = speedBase * (0.76 + Math.random() * 0.34);
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * frondSpeed,
          vy: Math.sin(angle) * frondSpeed - 32,
          color: '#FFB446',
          tipColor: '#FF443E',
          life: 2.0 + Math.random() * 0.45,
          size: 3.1,
          drag: 0.956,
          gravity: 98,
          trailLen: 18,
        });
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * frondSpeed * 0.7,
          vy: Math.sin(angle) * frondSpeed * 0.7 - 20,
          color: '#FFE096',
          tipColor: '#FFF8DF',
          life: 1.55 + Math.random() * 0.35,
          size: 2.1,
          drag: 0.954,
          gravity: 88,
          trailLen: 15,
        });
      }
      const wigglers = 14;
      for (let w = 0; w < wigglers; w++) {
        const angle = (Math.PI * 2 * w) / wigglers + 0.18 + (Math.random() - 0.5) * 0.2;
        const spd = speedBase * (0.84 + Math.random() * 0.3);
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          color: '#FFECC0',
          tipColor: '#FFFFFF',
          life: 1.55 + Math.random() * 0.4,
          size: 1.6,
          drag: 0.95,
          gravity: 46,
          strobe: true,
          wiggleAmp: 125 + Math.random() * 65,
          wiggleFreq: 26 + Math.random() * 12,
          trailLen: 14,
        });
      }
      return;
    }

    if (shellType === 'prism_chrysanthemum') {
      // GIF 3: Jewel-toned multi-color neon chrysanthemum (cyan, mint, orchid magenta, white-hot core)
      const palette = ['#54E6FF', '#6EFFC4', '#EE74FF', '#99BCFF'];
      const outer = 76;
      for (let i = 0; i < outer; i++) {
        const angle = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.09;
        const shellLayer = 0.26 + Math.pow(Math.random(), 0.42) * 0.84;
        const spd = speedBase * shellLayer;
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          color: palette[i % palette.length],
          tipColor: '#FFFFFF',
          life: 1.65 + Math.random() * 0.55,
          size: 2.2,
          drag: 0.948,
          gravity: 50,
          strobe: i % 3 === 0,
          trailLen: 16,
        });
      }
      return;
    }

    if (shellType === 'silver_strobe') {
      // GIF 4: Brilliant silver-white strobe chrysanthemum with crisp glowing streamers
      const count = 78;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
        const spd = speedBase * (0.28 + Math.pow(Math.random(), 0.4) * 0.82);
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          color: i % 3 === 0 ? '#C4E0FF' : '#F4F8FF',
          tipColor: '#FFFFFF',
          life: 1.6 + Math.random() * 0.55,
          size: 2.25,
          drag: 0.947,
          gravity: 48,
          strobe: true,
          trailLen: 16,
        });
      }
      return;
    }

    if (shellType === 'golden_willow') {
      // Long weeping golden champagne willow streamers cascading gracefully downward
      const count = 68;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = speedBase * (0.26 + Math.random() * 0.72);
        this.spawnSpark({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 26,
          color: i % 3 === 0 ? '#FFE7AE' : '#E8AD52',
          tipColor: '#FFF6DE',
          life: 2.2 + Math.random() * 0.7,
          size: 2.05,
          drag: 0.96,
          gravity: 92,
          strobe: true,
          trailLen: 18,
        });
      }
      return;
    }

    // Default: brocade_gold (GIF 6 — lush golden chrysanthemum with rosy-crimson tips and long parabolic droop)
    const count = 82;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.09;
      const spd = speedBase * (0.24 + Math.pow(Math.random(), 0.42) * 0.84);
      const warmHue = i % 4 === 0 ? '#FF8A65' : i % 2 === 0 ? '#FFD67E' : '#FFB856';
      this.spawnSpark({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 16,
        color: warmHue,
        tipColor: i % 3 === 0 ? '#FF786E' : '#FFF9E4',
        life: 1.9 + Math.random() * 0.55,
        size: 2.35,
        drag: 0.952,
        gravity: 78,
        strobe: i % 4 === 0,
        trailLen: 17,
      });
    }
  }

  public update(dtSec: number, isFinale = false): void {
    if (this.active) {
      this.elapsedSec += dtSec;

      for (let i = this.pendingLaunches.length - 1; i >= 0; i--) {
        const item = this.pendingLaunches[i];
        item.delaySec -= dtSec;
        if (item.delaySec <= 0) {
          this.launchRocket(item.nx, item.shellType, item.scale ?? 1);
          this.pendingLaunches.splice(i, 1);
        }
      }

      this.salvoTimer -= dtSec;
      if (this.salvoTimer <= 0) {
        this.scheduleMultiSalvo(isFinale);
        this.salvoTimer = isFinale
          ? 1.05 + Math.random() * 0.55
          : 1.45 + Math.random() * 0.75;
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += 290 * dtSec;
      const wobble = Math.sin(this.elapsedSec * r.wobbleFreq + r.wobblePhase) * 20;
      r.x += (r.vx + wobble) * dtSec;
      r.y += r.vy * dtSec;

      r.trailX.push(r.x);
      r.trailY.push(r.y);
      if (r.trailX.length > 22) {
        r.trailX.shift();
        r.trailY.shift();
      }

      if (Math.random() > 0.65) {
        this.spawnSpark({
          x: r.x + (Math.random() - 0.5) * 2.5,
          y: r.y,
          vx: (Math.random() - 0.5) * 14,
          vy: 18 + Math.random() * 24,
          color: '#FFC870',
          tipColor: '#FFF4D8',
          life: 0.35 + Math.random() * 0.2,
          size: 1.25,
          drag: 0.94,
          gravity: 22,
          trailLen: 5,
        });
      }

      if (r.y <= r.targetY || r.vy >= -22) {
        this.explode(r.x, r.y, r.shellType, r.scale);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.age += dtSec;
      if (f.age >= f.life) {
        this.flashes.splice(i, 1);
      }
    }

    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      const p = this.sparks[i];
      if (!p.active) continue;
      p.age += dtSec;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }

      const damp = Math.pow(p.drag, dtSec * 60);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dtSec;

      let stepX = p.vx * dtSec;
      let stepY = p.vy * dtSec;

      if (p.wiggleAmp > 0) {
        const mag = Math.hypot(p.vx, p.vy) || 1;
        const perpX = -p.vy / mag;
        const perpY = p.vx / mag;
        const osc = Math.sin(p.age * p.wiggleFreq + p.wigglePhase) * p.wiggleAmp * dtSec;
        stepX += perpX * osc;
        stepY += perpY * osc;
      }

      p.x += stepX;
      p.y += stepY;

      p.trailHead = (p.trailHead + 1) % p.trailLen;
      p.tx[p.trailHead] = p.x;
      p.ty[p.trailHead] = p.y;
      if (p.trailCount < p.trailLen) {
        p.trailCount += 1;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, wishAlpha: number): void {
    const hasVisuals =
      this.rockets.length > 0 || this.flashes.length > 0 || this.hasActiveSparks();

    if (hasVisuals) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Soft atmospheric sky blooms & core flashes
      for (const f of this.flashes) {
        const t = f.age / f.life;
        const radius = f.maxRadius * (0.35 + 0.65 * Math.sqrt(t));
        const alpha = Math.pow(1 - t, 1.85);
        ctx.globalAlpha = alpha;
        const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, radius);
        grad.addColorStop(0, f.coreColor);
        grad.addColorStop(0.22, f.glowColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Ascending sleek wobbly golden rocket comet ribbons
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const r of this.rockets) {
        const len = r.trailX.length;
        if (len >= 2) {
          const tailGrad = ctx.createLinearGradient(
            r.trailX[0],
            r.trailY[0],
            r.trailX[len - 1],
            r.trailY[len - 1],
          );
          tailGrad.addColorStop(0, 'rgba(255, 175, 85, 0)');
          tailGrad.addColorStop(0.55, r.glowColor);
          tailGrad.addColorStop(1, '#FFFDF5');

          ctx.globalAlpha = 0.36;
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.moveTo(r.trailX[0], r.trailY[0]);
          for (let j = 1; j < len; j++) ctx.lineTo(r.trailX[j], r.trailY[j]);
          ctx.stroke();

          ctx.globalAlpha = 0.94;
          ctx.lineWidth = 1.65;
          ctx.stroke();
        }

        // Sleek tapered incandescent rocket tip (no oversized ball)
        ctx.globalAlpha = 0.95;
        const headGlow = ctx.createRadialGradient(r.x, r.y, 0.4, r.x, r.y, 6.2);
        headGlow.addColorStop(0, '#FFFFFF');
        headGlow.addColorStop(0.45, r.glowColor);
        headGlow.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Long photographic tapered light-streak trails (zero per-particle gradient allocation)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < SPARK_POOL_SIZE; i++) {
        const p = this.sparks[i];
        if (!p.active || p.trailCount < 2) continue;

        const progress = p.age / p.life;
        let alpha = Math.max(0, 1 - Math.pow(progress, 1.8));
        if (p.strobe && progress > 0.36) {
          alpha *= 0.32 + 0.68 * Math.abs(Math.sin(p.age * 36 + i * 1.7));
        }
        if (alpha <= 0.04) continue;

        const oldestIdx = (p.trailHead - p.trailCount + 1 + p.trailLen) % p.trailLen;
        const midIdx = (oldestIdx + (p.trailCount >> 1)) % p.trailLen;
        const tailX = p.tx[oldestIdx];
        const tailY = p.ty[oldestIdx];
        const midX = p.tx[midIdx];
        const midY = p.ty[midIdx];
        const baseW = Math.max(0.95, p.size * (1.12 - 0.44 * progress));

        if (p.wiggleAmp > 0) {
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          for (let k = 1; k < p.trailCount; k++) {
            const idx = (oldestIdx + k) % p.trailLen;
            ctx.lineTo(p.tx[idx], p.ty[idx]);
          }
          ctx.globalAlpha = alpha * 0.28;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = baseW * 1.7;
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.95;
          ctx.strokeStyle = '#FFFDF7';
          ctx.lineWidth = baseW * 0.72;
          ctx.stroke();
        } else {
          // Slender ember tail (tail -> mid)
          ctx.globalAlpha = alpha * 0.36;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = baseW * 0.65;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(midX, midY);
          ctx.stroke();

          // Soft colored bloom halo around the leading streak (mid -> head)
          ctx.globalAlpha = alpha * 0.28;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = baseW * 1.85;
          ctx.beginPath();
          ctx.moveTo(midX, midY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          // Razor-crisp incandescent leading filament (mid -> head)
          ctx.globalAlpha = alpha * 0.98;
          ctx.strokeStyle = progress < 0.28 ? '#FFFFFF' : p.color;
          ctx.lineWidth = Math.max(0.8, baseW * 0.85);
          ctx.stroke();
        }

        // Crisp luminous tip + incandescent white-hot pinpoint center
        const tipR = Math.max(0.95, p.size * (0.62 - 0.2 * progress));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.tipColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, tipR, 0, Math.PI * 2);
        ctx.fill();

        if (progress < 0.65) {
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.55, tipR * 0.48), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Soft open-water lake reflections (strictly over water, never over the bank or trees)
      this.renderLakeReflections(ctx);

      ctx.restore();
    }

    // 5. "Happy New Year" message — fades in ONLY just before the fireworks end
    if (wishAlpha > 0.005) {
      this.renderFinaleWish(ctx, wishAlpha);
    }
  }

  private hasActiveSparks(): boolean {
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      if (this.sparks[i].active) return true;
    }
    return false;
  }

  private renderLakeReflections(ctx: CanvasRenderingContext2D): void {
    const lakeY = this.lakeTopY;
    const lakeH = this.height - lakeY;
    if (lakeH < 24) return;

    // Open water band stays clear of the silhouetted couple on the bottom-left grass bank
    const waterLeft = this.width < 640 ? this.width * 0.08 : this.width * 0.27;
    const waterRight = this.width < 640 ? this.width * 0.94 : this.width * 0.86;
    const waterWidth = Math.max(10, waterRight - waterLeft);

    ctx.save();
    ctx.beginPath();
    ctx.rect(waterLeft, lakeY, waterWidth, lakeH);
    ctx.clip();

    // Soft shimmering vertical light reflections for rising rockets over open water
    for (const r of this.rockets) {
      if (r.x < waterLeft || r.x > waterRight) continue;
      const distAbove = Math.max(0, lakeY - r.y);
      const refLen = Math.min(lakeH * 0.82, Math.max(24, distAbove * 0.34));
      const grad = ctx.createLinearGradient(r.x, lakeY, r.x, lakeY + refLen);
      grad.addColorStop(0, r.glowColor);
      grad.addColorStop(0.55, 'rgba(255, 195, 115, 0.18)');
      grad.addColorStop(1, 'rgba(255, 195, 115, 0)');
      ctx.globalAlpha = 0.44;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r.x, lakeY);
      ctx.lineTo(r.x + Math.sin(this.elapsedSec * 12 + r.wobblePhase) * 2.5, lakeY + refLen);
      ctx.stroke();
    }

    // Soft atmospheric colored light washes shimmering across the lake surface for each burst
    for (const f of this.flashes) {
      const distAbove = Math.max(10, lakeY - f.y);
      const refY = lakeY + Math.min(lakeH * 0.52, distAbove * 0.24);
      const t = f.age / f.life;
      const alpha = Math.pow(1 - t, 1.65) * 0.38;
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const rad = f.maxRadius * 0.78;
      const grad = ctx.createRadialGradient(f.x, refY, 2, f.x, refY, rad);
      grad.addColorStop(0, f.glowColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(f.x, refY, rad * 0.68, rad * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp tapered rippling water shimmer glints across open water
    ctx.lineCap = 'round';
    for (let i = 0; i < SPARK_POOL_SIZE; i += 6) {
      const p = this.sparks[i];
      if (!p.active || p.y >= lakeY || p.x < waterLeft || p.x > waterRight) continue;
      const progress = p.age / p.life;
      const distAbove = lakeY - p.y;
      const mirrorY = lakeY + distAbove * 0.24;
      if (mirrorY > this.height) continue;

      const depthFade = Math.max(0.25, 1 - (mirrorY - lakeY) / Math.max(1, lakeH));
      const alpha = (1 - progress * progress) * 0.28 * depthFade;
      if (alpha <= 0.03) continue;

      const rippleX = Math.sin(this.elapsedSec * 8.5 + mirrorY * 0.16 + i) * 3.5;
      const halfSpan = 2.6 + (1 - depthFade) * 3.2;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.95, p.size * 0.58);
      ctx.beginPath();
      ctx.moveTo(p.x + rippleX - halfSpan, mirrorY);
      ctx.lineTo(p.x + rippleX + halfSpan, mirrorY);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderFinaleWish(ctx: CanvasRenderingContext2D, wishAlpha: number): void {
    const shimmer = 0.88 + 0.12 * Math.sin(this.elapsedSec * 2.4);
    const isNarrow = this.width < 640;
    const headlineSize = isNarrow
      ? Math.max(38, Math.round(this.width * 0.108))
      : Math.min(76, Math.round(this.width * 0.058));
    const centerY = this.height * 0.44;
    const riseOffset = (1 - wishAlpha) * 14;

    ctx.save();
    ctx.globalAlpha = wishAlpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const haloR = isNarrow ? this.width * 0.62 : 460;
    const glow = ctx.createRadialGradient(
      this.width / 2,
      centerY + riseOffset,
      10,
      this.width / 2,
      centerY + riseOffset,
      haloR,
    );
    glow.addColorStop(0, 'rgba(5, 8, 20, 0.62)');
    glow.addColorStop(0.55, 'rgba(5, 8, 20, 0.24)');
    glow.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.width / 2, centerY + riseOffset, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `500 ${headlineSize}px "Source Serif 4", Georgia, serif`;
    ctx.fillStyle = `rgba(244, 201, 122, ${0.32 * shimmer})`;
    ctx.fillText('Happy New Year', this.width / 2, centerY + riseOffset - headlineSize * 0.44 + 2.5);
    ctx.fillStyle = '#FFF7E8';
    ctx.fillText('Happy New Year', this.width / 2, centerY + riseOffset - headlineSize * 0.44);

    ctx.font = `600 ${Math.round(headlineSize * 1.08)}px "Source Serif 4", Georgia, serif`;
    ctx.fillStyle = `rgba(244, 201, 122, ${0.34 * shimmer})`;
    ctx.fillText('2027', this.width / 2, centerY + riseOffset + headlineSize * 0.54 + 3);
    ctx.fillStyle = '#F6CE82';
    ctx.fillText('2027', this.width / 2, centerY + riseOffset + headlineSize * 0.54);

    ctx.restore();
  }
}
