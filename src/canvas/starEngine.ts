import { CONFIG } from '../config';
import {
  chooseStarKind,
  computeStarOpacity,
  findHitStar,
  getMemoryStarProbability,
  pickTargetActiveStars,
  type GameStarKind,
} from './starMath';

interface AmbientStar {
  nx: number;
  ny: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  length: number;
}

export interface GameStar {
  id: number;
  x: number;
  y: number;
  kind: GameStarKind;
  ageMs: number;
  lifeMs: number;
  opacity: number;
  scale: number;
  pulsePhase: number;
  spikeTilt: number;
}

interface SparkleParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
}

interface FloatingWhisper {
  text: string;
  x: number;
  y: number;
  age: number;
  life: number;
}

export interface SceneLayout {
  horizonY: number;
  lakeTopY: number;
  moonX: number;
  moonY: number;
  moonRadius: number;
}

const AMBIENT_COLORS = ['#FFFFFF', '#EAF2FF', '#FFF4DC', '#DCE8FF'];
const SPARKLE_POOL_SIZE = 260;

export class StarEngine {
  private width = 1280;
  private height = 720;
  private ambientStars: AmbientStar[] = [];
  private shootingStars: ShootingStar[] = [];
  private gameStars: GameStar[] = [];
  private sparkles: SparkleParticle[] = [];
  private sparkleCursor = 0;
  private whispers: FloatingWhisper[] = [];
  private nextStarId = 1;
  private nextShootingTimer = 4.2;
  private targetActiveCount = 6;
  private spawnCooldownMs = 0;
  private whisperIndex = 0;
  private timeSec = 0;

  // Dynamic memory star progression (90% -> 40%)
  private foundCount = 0;
  private totalMemories: number = CONFIG.TOTAL_PHOTOS;

  // Main background image + offscreen 1:1 physical-pixel cover-cropped cache
  private bgCanvas: HTMLCanvasElement | null = null;
  private pixelW = 1280;
  private pixelH = 720;
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private sceneLayout: SceneLayout = {
    horizonY: 565,
    lakeTopY: 565,
    moonX: 698,
    moonY: 105,
    moonRadius: 42,
  };

  constructor() {
    for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
      this.sparkles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        age: 0,
        life: 1,
        size: 2,
        color: '#FFF4DC',
      });
    }
    this.initAmbientStars(90);
    this.loadBackgroundImage();
  }

  private loadBackgroundImage(): void {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.decoding = 'async';
    let triedFallback = false;

    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
      this.rebuildBackgroundCache();
    };
    img.onerror = () => {
      if (!triedFallback && CONFIG.BACKGROUND_IMAGE_FALLBACK_URL) {
        triedFallback = true;
        img.src = CONFIG.BACKGROUND_IMAGE_FALLBACK_URL;
      }
    };
    img.src = CONFIG.BACKGROUND_IMAGE_URL;
  }

  public isBackgroundLoaded(): boolean {
    return this.bgLoaded;
  }

  public getSceneLayout(): SceneLayout {
    return this.sceneLayout;
  }

  public setProgress(foundCount: number, totalMemories: number): void {
    this.foundCount = Math.max(0, foundCount);
    this.totalMemories = Math.max(1, totalMemories);
  }

  public getCurrentMemoryProbability(): number {
    return getMemoryStarProbability(
      this.foundCount,
      this.totalMemories,
      CONFIG.MEMORY_STAR_START_PROBABILITY,
      CONFIG.MEMORY_STAR_MIN_PROBABILITY,
    );
  }

  public resize(width: number, height: number, pixelW?: number, pixelH?: number): void {
    const prevW = this.width || width;
    const prevH = this.height || height;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelW = Math.max(1, Math.round(pixelW ?? this.width));
    this.pixelH = Math.max(1, Math.round(pixelH ?? this.height));

    this.rebuildBackgroundCache();

    // Keep active game stars comfortably inside the sky above the mountain ridge and away from the moon
    const maxSkyY = Math.max(140, this.sceneLayout.horizonY - 56);
    const { moonX, moonY, moonRadius } = this.sceneLayout;
    const minMoonClear = moonRadius * 2.1;
    for (const star of this.gameStars) {
      star.x = Math.min(this.width - 40, Math.max(40, (star.x / prevW) * this.width));
      star.y = Math.min(maxSkyY, Math.max(88, (star.y / prevH) * this.height));
      const dx = star.x - moonX;
      const dy = star.y - moonY;
      const dist = Math.hypot(dx, dy);
      if (dist < minMoonClear) {
        const ang = dist > 1 ? Math.atan2(dy, dx) : Math.PI * 0.75;
        star.x = Math.min(this.width - 40, Math.max(40, moonX + Math.cos(ang) * minMoonClear));
        star.y = Math.min(maxSkyY, Math.max(88, moonY + Math.sin(ang) * minMoonClear));
      }
    }

    const desiredAmbient = Math.min(110, Math.max(55, Math.round((this.width * this.height) / 11500)));
    if (Math.abs(desiredAmbient - this.ambientStars.length) > 25) {
      this.initAmbientStars(desiredAmbient);
    }
  }

  private initAmbientStars(count: number): void {
    this.ambientStars = [];
    for (let i = 0; i < count; i++) {
      this.ambientStars.push({
        nx: Math.random(),
        ny: Math.pow(Math.random(), 0.88) * 0.72, // stay above mountain silhouettes
        radius: 0.55 + Math.random() * 1.15,
        baseAlpha: 0.18 + Math.random() * 0.5,
        twinkleSpeed: 0.9 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        color: AMBIENT_COLORS[Math.floor(Math.random() * AMBIENT_COLORS.length)],
      });
    }
  }

  public getActiveGameStarCount(): number {
    return this.gameStars.length;
  }

  public getGameStarPositions(): ReadonlyArray<{
    id: number;
    x: number;
    y: number;
    kind: GameStarKind;
    opacity: number;
  }> {
    return this.gameStars;
  }

  public clearGameStars(): void {
    this.gameStars = [];
    this.spawnCooldownMs = 0;
  }

  public seedInitialGameStars(): void {
    this.gameStars = [];
    const count = pickTargetActiveStars(
      CONFIG.MIN_GLOWING_STARS + 1,
      CONFIG.MAX_GLOWING_STARS - 1,
      Math.random(),
    );
    this.targetActiveCount = count;
    for (let i = 0; i < count; i++) {
      // Guarantee at least one memory star right away while honoring dynamic 90%->40% probability
      const star = this.createGameStar(i === 0 ? 'memory' : undefined);
      star.ageMs = star.lifeMs * (0.2 + Math.random() * 0.34);
      star.opacity = computeStarOpacity(star.ageMs, star.lifeMs);
      this.gameStars.push(star);
    }
  }

  private createGameStar(forcedKind?: GameStarKind): GameStar {
    const memoryProb = this.getCurrentMemoryProbability();
    const kind = forcedKind ?? chooseStarKind(Math.random(), memoryProb);
    const lifeMs =
      CONFIG.STAR_MIN_GLOW_MS +
      Math.random() * (CONFIG.STAR_MAX_GLOW_MS - CONFIG.STAR_MIN_GLOW_MS);

    const { horizonY, moonX, moonY, moonRadius } = this.sceneLayout;
    const isShortViewport = this.height <= 480;
    const padX = Math.max(isShortViewport ? 34 : 44, this.width * 0.065);
    const topSafe = isShortViewport ? Math.max(52, this.height * 0.13) : Math.max(88, this.height * 0.11);
    const bottomSafe = Math.max(
      topSafe + 72,
      Math.min(this.height * (isShortViewport ? 0.72 : 0.67), horizonY - (isShortViewport ? 34 : 54)),
    );
    const hudSafeY = isShortViewport ? 74 : 120;
    const minStarSpacing = isShortViewport ? 62 : 86;

    let x = this.width * 0.5;
    let y = (topSafe + bottomSafe) * 0.5;

    for (let attempt = 0; attempt < 26; attempt++) {
      const cx = padX + Math.random() * Math.max(10, this.width - padX * 2);
      const cy = topSafe + Math.random() * Math.max(10, bottomSafe - topSafe);

      // Avoid sitting directly over the moon in the photograph
      if (Math.hypot(cx - moonX, cy - moonY) < moonRadius * 2.15) continue;

      // Avoid top-left counter / top-right controls HUD zones
      if (cy < hudSafeY && (cx < 160 || cx > this.width - 240)) continue;

      // Avoid crowding other active interactive stars
      const tooClose = this.gameStars.some((s) => Math.hypot(s.x - cx, s.y - cy) < minStarSpacing);
      if (tooClose) continue;

      x = cx;
      y = cy;
      break;
    }

    return {
      id: this.nextStarId++,
      x,
      y,
      kind,
      ageMs: 0,
      lifeMs,
      opacity: 0,
      scale: kind === 'memory' ? 0.96 + Math.random() * 0.28 : 0.78 + Math.random() * 0.2,
      pulsePhase: Math.random() * Math.PI * 2,
      spikeTilt: (Math.random() - 0.5) * 0.05,
    };
  }

  public update(dtSec: number, gameActive: boolean, gamePaused: boolean): void {
    this.timeSec += dtSec;

    // Gentle ambient shooting stars high in the sky
    this.nextShootingTimer -= dtSec;
    if (this.nextShootingTimer <= 0 && this.shootingStars.length < 2) {
      this.spawnAmbientShootingStar();
      this.nextShootingTimer = gameActive ? 8 + Math.random() * 9 : 6 + Math.random() * 7;
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.age += dtSec;
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      if (s.age >= s.life) {
        this.shootingStars.splice(i, 1);
      }
    }

    // Update tap burst sparkles
    for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
      const p = this.sparkles[i];
      if (!p.active) continue;
      p.age += dtSec;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      p.vx *= 0.965;
      p.vy = p.vy * 0.965 + 22 * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
    }

    // Update floating whispers
    for (let i = this.whispers.length - 1; i >= 0; i--) {
      const w = this.whispers[i];
      w.age += dtSec;
      w.y -= 18 * dtSec;
      if (w.age >= w.life) {
        this.whispers.splice(i, 1);
      }
    }

    // Pause interactive star timers cleanly while PhotoModal or HowToPlay is open
    if (!gameActive || gamePaused) return;

    const dtMs = dtSec * 1000;
    for (let i = this.gameStars.length - 1; i >= 0; i--) {
      const star = this.gameStars[i];
      star.ageMs += dtMs;
      star.opacity = computeStarOpacity(star.ageMs, star.lifeMs);
      if (star.ageMs >= star.lifeMs) {
        this.gameStars.splice(i, 1);
      }
    }

    this.spawnCooldownMs -= dtMs;
    if (this.gameStars.length < this.targetActiveCount && this.spawnCooldownMs <= 0) {
      // Ensure at least one memory star is always reachable in the sky
      const hasMemory = this.gameStars.some((s) => s.kind === 'memory');
      this.gameStars.push(this.createGameStar(!hasMemory ? 'memory' : undefined));
      this.spawnCooldownMs = 240 + Math.random() * 440;
    }

    if (Math.random() < dtSec * 0.25) {
      this.targetActiveCount = pickTargetActiveStars(
        CONFIG.MIN_GLOWING_STARS,
        CONFIG.MAX_GLOWING_STARS,
        Math.random(),
      );
    }
  }

  private spawnAmbientShootingStar(): void {
    const startX = this.width * (0.12 + Math.random() * 0.68);
    const startY = this.height * (0.04 + Math.random() * 0.24);
    const speed = 290 + Math.random() * 210;
    const angle = Math.PI * 0.14 + Math.random() * 0.16;
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: 0.7 + Math.random() * 0.45,
      length: 72 + Math.random() * 58,
    });
  }

  public handleTap(tapX: number, tapY: number, isTouch: boolean): 'memory' | 'decoy' | null {
    const hitRadius =
      CONFIG.STAR_HIT_RADIUS_PX + (isTouch ? CONFIG.STAR_HIT_RADIUS_TOUCH_BONUS_PX : 0);
    const hit = findHitStar(this.gameStars, tapX, tapY, hitRadius);
    if (!hit) return null;

    const idx = this.gameStars.findIndex((s) => s.id === hit.id);
    if (idx !== -1) {
      this.gameStars.splice(idx, 1);
    }

    if (hit.kind === 'memory') {
      this.emitSparkleBurst(hit.x, hit.y, 28, ['#FFFFFF', '#FFF4D8', '#F6D28B', '#E8B86A']);
      return 'memory';
    }

    // Blank star burst + subtle poetic whisper
    this.emitSparkleBurst(hit.x, hit.y, 20, ['#FFFFFF', '#E6F0FF', '#C4D7F5', '#DCE4F8']);
    const text = CONFIG.DECOY_WHISPERS[this.whisperIndex % CONFIG.DECOY_WHISPERS.length];
    this.whisperIndex += 1;
    const safeX = Math.min(this.width - 135, Math.max(135, hit.x));
    const safeY = Math.max(105, hit.y - 24);
    this.whispers.push({ text, x: safeX, y: safeY, age: 0, life: 2.1 });
    return 'decoy';
  }

  private emitSparkleBurst(x: number, y: number, count: number, palette: string[]): void {
    for (let i = 0; i < count; i++) {
      const p = this.sparkles[this.sparkleCursor];
      this.sparkleCursor = (this.sparkleCursor + 1) % SPARKLE_POOL_SIZE;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 36 + Math.random() * 120;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.age = 0;
      p.life = 0.52 + Math.random() * 0.62;
      p.size = 1.4 + Math.random() * 2.2;
      p.color = palette[Math.floor(Math.random() * palette.length)];
    }
  }

  private rebuildBackgroundCache(): void {
    if (typeof document === 'undefined') return;
    const off = document.createElement('canvas');
    off.width = this.pixelW;
    off.height = this.pixelH;
    const octx = off.getContext('2d');
    if (!octx) return;

    if (this.bgLoaded && this.bgImage && this.bgImage.naturalWidth > 0 && this.bgImage.naturalHeight > 0) {
      const img = this.bgImage;
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      const canvasRatio = this.width / this.height;
      const imgRatio = imgW / imgH;

      let sx = 0;
      let sy = 0;
      let sw = imgW;
      let sh = imgH;

      if (canvasRatio > imgRatio) {
        // Wider viewport: crop vertically, anchored slightly toward the bottom so the lake & couple stay visible
        sh = imgW / canvasRatio;
        sy = (imgH - sh) * 0.62;
      } else {
        // Portrait / narrower viewport: crop horizontally around 44% X so moon, Milky Way, lake, and couple stay framed
        sw = imgH * canvasRatio;
        sx = (imgW - sw) * 0.44;
      }

      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, sx, sy, sw, sh, 0, 0, this.pixelW, this.pixelH);

      // Compute exact mapped screen-space landmarks for moon avoidance & firework lake horizon
      const mapX = (normX: number) => ((normX * imgW - sx) / sw) * this.width;
      const mapY = (normY: number) => ((normY * imgH - sy) / sh) * this.height;
      const scaleY = this.height / sh;

      const horizonY = Math.max(this.height * 0.65, Math.min(this.height * 0.9, mapY(CONFIG.BG_LAKE_HORIZON_RATIO)));
      this.sceneLayout = {
        horizonY,
        lakeTopY: Math.min(this.height - 20, horizonY + this.height * 0.015),
        moonX: mapX(CONFIG.BG_MOON_CENTER_X_RATIO),
        moonY: mapY(CONFIG.BG_MOON_CENTER_Y_RATIO),
        moonRadius: Math.max(28, imgH * 0.064 * scaleY),
      };
    } else {
      // Graceful midnight fallback while the photograph finishes decoding
      const sky = octx.createLinearGradient(0, 0, 0, this.pixelH);
      sky.addColorStop(0, '#040814');
      sky.addColorStop(0.55, '#0b142b');
      sky.addColorStop(0.82, '#141e38');
      sky.addColorStop(1, '#090e1c');
      octx.fillStyle = sky;
      octx.fillRect(0, 0, this.pixelW, this.pixelH);

      const horizonY = this.height * CONFIG.BG_LAKE_HORIZON_RATIO;
      this.sceneLayout = {
        horizonY,
        lakeTopY: horizonY,
        moonX: this.width * CONFIG.BG_MOON_CENTER_X_RATIO,
        moonY: this.height * CONFIG.BG_MOON_CENTER_Y_RATIO,
        moonRadius: 38,
      };
    }

    this.bgCanvas = off;
  }

  public renderBackground(ctx: CanvasRenderingContext2D, gameActive: boolean): void {
    // 1. Exact 1:1 physical-pixel blit of pre-rendered 4K night sky photograph (zero resampling blur)
    if (this.bgCanvas) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.bgCanvas, 0, 0);
      ctx.restore();
    } else {
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Crisp live twinkling micro-stars layered gently in the upper sky
    const skyLimitY = this.sceneLayout.horizonY - 22;
    for (let i = 0; i < this.ambientStars.length; i++) {
      const s = this.ambientStars[i];
      const sy = s.ny * this.height;
      if (sy > skyLimitY) continue;
      const sx = s.nx * this.width;
      const twinkle = 0.42 + 0.58 * Math.sin(this.timeSec * s.twinkleSpeed + s.phase);
      const alpha = s.baseAlpha * twinkle * (gameActive ? 0.62 : 0.85);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle razor-crisp pinpoint glint on the brightest ambient stars
      if (s.radius > 1.32 && twinkle > 0.72) {
        const arm = s.radius * 3.1;
        ctx.globalAlpha = alpha * 0.45;
        ctx.fillRect(sx - arm, sy - 0.35, arm * 2, 0.7);
        ctx.fillRect(sx - 0.35, sy - arm, 0.7, arm * 2);
      }
    }
    ctx.globalAlpha = 1;

    // 3. Occasional crisp shooting stars gliding across the sky
    for (const st of this.shootingStars) {
      const lifeRatio = 1 - st.age / st.life;
      const mag = Math.hypot(st.vx, st.vy) || 1;
      const tailX = st.x - (st.vx / mag) * st.length;
      const tailY = st.y - (st.vy / mag) * st.length;
      const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 253, 245, ${0.95 * lifeRatio})`);
      grad.addColorStop(0.25, `rgba(255, 246, 224, ${0.55 * lifeRatio})`);
      grad.addColorStop(1, 'rgba(255, 250, 238, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.globalAlpha = 0.9 * lifeRatio;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(st.x, st.y, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  public renderGameStarsAndFx(ctx: CanvasRenderingContext2D, showGameStars: boolean): void {
    // 1. Render photographic diffraction-spike stars matching the sky photograph
    if (showGameStars) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const star of this.gameStars) {
        if (star.opacity <= 0.01) continue;
        const pulse = 0.9 + 0.16 * Math.sin(this.timeSec * 3.8 + star.pulsePhase);
        const twinkleSpike = 0.88 + 0.2 * Math.sin(this.timeSec * 5.2 + star.pulsePhase * 1.3);
        const alpha = star.opacity;

        ctx.save();
        ctx.translate(star.x, star.y);
        ctx.rotate(star.spikeTilt);

        if (star.kind === 'memory') {
          this.drawPhotographicStar(ctx, {
            scale: star.scale * pulse,
            spikeLengthV: 30 * star.scale * twinkleSpike,
            spikeLengthH: 23 * star.scale * twinkleSpike,
            diagonalSpike: 9.5 * star.scale * pulse,
            haloRadius: 34 * star.scale * pulse,
            coreRadius: 4.0 * star.scale,
            haloInner: 'rgba(255, 248, 228, 0.82)',
            haloMid: 'rgba(246, 214, 152, 0.34)',
            haloOuter: 'rgba(246, 214, 152, 0)',
            spikeTint: 'rgba(255, 246, 224, 0.95)',
            alpha,
          });
        } else {
          // Blank star: same authentic photographic diffraction-spike language from the sky image,
          // slightly cooler starlight tint and more slender rays
          this.drawPhotographicStar(ctx, {
            scale: star.scale * pulse,
            spikeLengthV: 21 * star.scale * twinkleSpike,
            spikeLengthH: 16 * star.scale * twinkleSpike,
            diagonalSpike: 0,
            haloRadius: 24 * star.scale * pulse,
            coreRadius: 3.1 * star.scale,
            haloInner: 'rgba(238, 246, 255, 0.72)',
            haloMid: 'rgba(176, 206, 255, 0.26)',
            haloOuter: 'rgba(176, 206, 255, 0)',
            spikeTint: 'rgba(234, 244, 255, 0.88)',
            alpha: alpha * 0.92,
          });
        }

        ctx.restore();
      }

      ctx.restore();
    }

    // 2. Render tap burst sparkles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
      const p = this.sparkles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Render gentle floating whispers when tapping a blank star
    if (this.whispers.length > 0) {
      ctx.save();
      ctx.font = '500 15px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const w of this.whispers) {
        const progress = w.age / w.life;
        const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, (1 - progress) / 0.8);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(5, 8, 20, 0.8)';
        ctx.fillText(w.text, w.x, w.y + 1.5);
        ctx.fillStyle = '#F7EFE0';
        ctx.fillText(w.text, w.x, w.y);
      }
      ctx.restore();
    }
  }

  /**
   * Renders a realistic astronomical lens-diffraction star matching the bright
   * stars visible in the night sky photograph (soft atmospheric bloom + slender
   * tapered 4-point diffraction needles + intense incandescent pinpoint core).
   */
  private drawPhotographicStar(
    ctx: CanvasRenderingContext2D,
    opts: {
      scale: number;
      spikeLengthV: number;
      spikeLengthH: number;
      diagonalSpike: number;
      haloRadius: number;
      coreRadius: number;
      haloInner: string;
      haloMid: string;
      haloOuter: string;
      spikeTint: string;
      alpha: number;
    },
  ): void {
    const {
      spikeLengthV,
      spikeLengthH,
      diagonalSpike,
      haloRadius,
      coreRadius,
      haloInner,
      haloMid,
      haloOuter,
      spikeTint,
      alpha,
    } = opts;

    ctx.globalAlpha = alpha;

    // 1. Wide soft atmospheric bloom halo
    const halo = ctx.createRadialGradient(0, 0, 0.5, 0, 0, haloRadius);
    halo.addColorStop(0, haloInner);
    halo.addColorStop(0.28, haloMid);
    halo.addColorStop(1, haloOuter);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Vertical needle diffraction spike (soft luminous aura + razor-crisp pure-white inner filament)
    const vGrad = ctx.createLinearGradient(0, -spikeLengthV, 0, spikeLengthV);
    vGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    vGrad.addColorStop(0.34, spikeTint);
    vGrad.addColorStop(0.5, '#FFFFFF');
    vGrad.addColorStop(0.66, spikeTint);
    vGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.moveTo(0, -spikeLengthV);
    ctx.lineTo(1.5, 0);
    ctx.lineTo(0, spikeLengthV);
    ctx.lineTo(-1.5, 0);
    ctx.closePath();
    ctx.fill();

    // Razor-sharp inner pure-white vertical core needle
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.moveTo(0, -spikeLengthV * 0.78);
    ctx.lineTo(0.55, 0);
    ctx.lineTo(0, spikeLengthV * 0.78);
    ctx.lineTo(-0.55, 0);
    ctx.closePath();
    ctx.fill();

    // 3. Horizontal needle diffraction spike (soft outer + crisp inner core)
    ctx.globalAlpha = alpha;
    const hGrad = ctx.createLinearGradient(-spikeLengthH, 0, spikeLengthH, 0);
    hGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    hGrad.addColorStop(0.34, spikeTint);
    hGrad.addColorStop(0.5, '#FFFFFF');
    hGrad.addColorStop(0.66, spikeTint);
    hGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-spikeLengthH, 0);
    ctx.lineTo(0, 1.35);
    ctx.lineTo(spikeLengthH, 0);
    ctx.lineTo(0, -1.35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.moveTo(-spikeLengthH * 0.78, 0);
    ctx.lineTo(0, 0.5);
    ctx.lineTo(spikeLengthH * 0.78, 0);
    ctx.lineTo(0, -0.5);
    ctx.closePath();
    ctx.fill();

    // 4. Subtle crisp diagonal micro-rays on memory stars
    if (diagonalSpike > 0) {
      ctx.save();
      ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = alpha * 0.6;
      const dGrad = ctx.createLinearGradient(0, -diagonalSpike, 0, diagonalSpike);
      dGrad.addColorStop(0, 'rgba(255, 246, 224, 0)');
      dGrad.addColorStop(0.5, '#FFFFFF');
      dGrad.addColorStop(1, 'rgba(255, 246, 224, 0)');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.moveTo(0, -diagonalSpike);
      ctx.lineTo(0.75, 0);
      ctx.lineTo(0, diagonalSpike);
      ctx.lineTo(-0.75, 0);
      ctx.closePath();
      ctx.fill();

      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -diagonalSpike);
      ctx.lineTo(0.75, 0);
      ctx.lineTo(0, diagonalSpike);
      ctx.lineTo(-0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Blazing crystal-sharp white-hot pinpoint stellar core
    ctx.globalAlpha = alpha;
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, coreRadius * 1.9);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.42, 'rgba(255, 253, 246, 0.96)');
    core.addColorStop(1, 'rgba(255, 248, 228, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Specular diamond pinpoint center
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.25, coreRadius * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
}
