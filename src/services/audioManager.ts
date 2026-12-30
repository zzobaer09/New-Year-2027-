import { BGM_TRACK, BGM_TRACK_URL, FIREWORKS_SFX_URL, type MusicTrack } from '../data/audio';

const MUTE_STORAGE_KEY = 'midnight-2027-muted';
const BGM_VOLUME = 0.34;

const CELESTA_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export type AudioPlaybackStatus = 'idle' | 'ready' | 'playing' | 'paused-blocked';

export interface AudioDebugSnapshot {
  status: AudioPlaybackStatus;
  track: MusicTrack;
  loop: boolean;
  muted: boolean;
  bgmVolume: number;
  fireworkBoost: number;
}

/**
 * Handles mobile first-tap audio unlock, seamless looping of Constellations.mp3,
 * and bold, punchy Web Audio fireworks + star chime sound effects protected by
 * a dynamics compressor so multi-launch salvos sound cinematic without clipping.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmEl: HTMLAudioElement | null = null;
  private sfxEl: HTMLAudioElement | null = null;

  private unlocked = false;
  private muted = false;
  private bgmActive = false;
  private blocked = false;
  private disposed = false;
  private status: AudioPlaybackStatus = 'idle';
  private lastLaunchAudioMs = 0;
  private lastBurstAudioMs = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch {
        this.muted = false;
      }

      if (typeof Audio !== 'undefined') {
        const el = new Audio(BGM_TRACK_URL);
        el.loop = true;
        el.preload = 'auto';
        el.muted = this.muted;
        el.volume = this.muted ? 0 : BGM_VOLUME;
        this.bgmEl = el;
        this.status = 'ready';
      }
    }

    this.syncDebugSnapshot();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, nextMuted ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0 : 1, this.ctx.currentTime, 0.03);
    }

    if (this.bgmEl) {
      this.bgmEl.muted = nextMuted;
      this.bgmEl.volume = nextMuted ? 0 : BGM_VOLUME;
    }
    if (this.sfxEl) {
      this.sfxEl.muted = nextMuted;
    }

    this.syncDebugSnapshot();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Pauses looping BGM while the mobile portrait rotation warning is active,
   * and resumes seamlessly when rotated back to landscape.
   */
  public setBlocked(nextBlocked: boolean): void {
    if (this.blocked === nextBlocked) return;
    this.blocked = nextBlocked;

    if (!this.bgmEl) return;

    if (nextBlocked) {
      if (!this.bgmEl.paused) {
        this.bgmEl.pause();
      }
      if (this.bgmActive) {
        this.status = 'paused-blocked';
      }
    } else if (this.bgmActive && this.unlocked) {
      this.bgmEl.muted = this.muted;
      this.bgmEl.volume = this.muted ? 0 : BGM_VOLUME;
      this.status = 'playing';
      void this.bgmEl.play().catch(() => {});
    }

    this.syncDebugSnapshot();
  }

  private getOutputNode(): AudioNode | null {
    if (!this.ctx) return null;
    return this.masterGain ?? this.ctx.destination;
  }

  /**
   * Must be called inside a user gesture handler (INTRO tap).
   */
  public unlock(): void {
    this.unlocked = true;

    if (typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -8;
        this.compressor.knee.value = 16;
        this.compressor.ratio.value = 5;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
        this.createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }

    if (FIREWORKS_SFX_URL && !this.sfxEl) {
      const sfx = new Audio(FIREWORKS_SFX_URL);
      sfx.preload = 'auto';
      sfx.volume = 0;
      sfx.muted = true;
      this.sfxEl = sfx;
      const sfxPromise = sfx.play();
      if (sfxPromise) {
        sfxPromise
          .then(() => {
            sfx.pause();
            sfx.currentTime = 0;
            sfx.muted = this.muted;
            sfx.volume = this.muted ? 0 : 0.85;
          })
          .catch(() => {});
      }
    }
  }

  public startBgm(): void {
    this.bgmActive = true;
    if (!this.unlocked || this.blocked || !this.bgmEl) {
      this.syncDebugSnapshot();
      return;
    }

    this.bgmEl.loop = true;
    this.bgmEl.muted = this.muted;
    this.bgmEl.volume = this.muted ? 0 : BGM_VOLUME;
    this.status = 'playing';

    if (this.bgmEl.paused) {
      void this.bgmEl.play().catch(() => {});
    }

    this.syncDebugSnapshot();
  }

  public getDebugSnapshot(): AudioDebugSnapshot {
    return {
      status: this.status,
      track: BGM_TRACK,
      loop: this.bgmEl?.loop ?? true,
      muted: this.muted,
      bgmVolume: BGM_VOLUME,
      fireworkBoost: 4.5,
    };
  }

  private syncDebugSnapshot(): void {
    if (typeof window === 'undefined') return;
    (window as unknown as { __MIDNIGHT_AUDIO__?: AudioDebugSnapshot }).__MIDNIGHT_AUDIO__ =
      this.getDebugSnapshot();
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.round(sampleRate * 1.8);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public playFireworkLaunch(): void {
    const out = this.getOutputNode();
    if (
      !this.unlocked ||
      this.muted ||
      this.blocked ||
      !this.ctx ||
      !out ||
      this.ctx.state !== 'running' ||
      !this.noiseBuffer
    ) {
      return;
    }

    const nowMs = performance.now();
    if (nowMs - this.lastLaunchAudioMs < 75) return;
    this.lastLaunchAudioMs = nowMs;

    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920 + Math.random() * 580, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.5);
    filter.Q.value = 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.075);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    source.start(now);
    source.stop(now + 0.66);
  }

  public playFireworkBurst(intensity = 1): void {
    if (!this.unlocked || this.muted || this.blocked) return;

    const nowMs = performance.now();
    if (nowMs - this.lastBurstAudioMs < 60) return;
    this.lastBurstAudioMs = nowMs;

    if (this.sfxEl && FIREWORKS_SFX_URL) {
      try {
        if (this.sfxEl.paused) {
          this.sfxEl.currentTime = 0;
          this.sfxEl.muted = this.muted;
          this.sfxEl.volume = 0.85;
          void this.sfxEl.play().catch(() => {});
        }
      } catch {
        // Fall through to Web Audio
      }
      return;
    }

    const out = this.getOutputNode();
    if (!this.ctx || !out || this.ctx.state !== 'running' || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(1.25, Math.max(0.5, intensity));

    // 1. Deep resonant low-end firework shell boom across the lake
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    const startFreq = 112 + Math.random() * 38;
    sub.frequency.setValueAtTime(startFreq, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.56);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.48 * clamped, now + 0.016);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.72);

    // 2. Sharp crisp aerial crack transient on shell detonation
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(1450 + Math.random() * 750, now);
    crackFilter.Q.value = 1.1;

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.0001, now);
    crackGain.gain.exponentialRampToValueAtTime(0.36 * clamped, now + 0.008);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(out);
    crack.start(now);
    crack.stop(now + 0.25);

    // 3. Rich lingering firework crackle & sparkle shimmer tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400 + Math.random() * 1600, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 1.25);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.34 * clamped, now + 0.024);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(out);
    noise.start(now);
    noise.stop(now + 1.38);
  }

  public playMemoryStarCatch(countSoFar: number): void {
    const out = this.getOutputNode();
    if (!this.unlocked || this.muted || this.blocked || !this.ctx || !out || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const base = CELESTA_SCALE[countSoFar % CELESTA_SCALE.length];
    const notes = [base, base * 1.25, base * 1.5];

    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.08 - i * 0.015, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playDecoyTap(): void {
    const out = this.getOutputNode();
    if (!this.unlocked || this.muted || this.blocked || !this.ctx || !out || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.048, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playEnvelopeOpen(): void {
    const out = this.getOutputNode();
    if (!this.unlocked || this.muted || this.blocked || !this.ctx || !out || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const arpeggio = [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5];
    arpeggio.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.bgmEl) {
      this.bgmEl.pause();
      this.bgmEl.removeAttribute('src');
      this.bgmEl.load();
      this.bgmEl = null;
    }
    if (this.sfxEl) {
      this.sfxEl.pause();
      this.sfxEl = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
    }
  }
}
