import { GameSettings } from '../types/game';

/**
 * Sound-Effects-Only & Natural Ambience Manager (Strict No-Music Policy).
 * Generates non-musical physical footsteps (asphalt vs metal), jump/land/slide/climb foley,
 * hoverboard propulsion, mechanical crate unsealing, and non-musical environmental ambience.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private sfxVol = 0.8;
  private noiseBuffer: AudioBuffer | null = null;

  // Non-musical continuous environmental ambience nodes (stopped immediately on pause/exit)
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceActiveEnv: string | null = null;
  private chirpTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      // Pink-ish soft noise so ambience sounds natural rather than harsh white static
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.4));
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public applySettings(settings: Pick<GameSettings, 'sfxEnabled' | 'sfxVolume'>) {
    this.sfxEnabled = settings.sfxEnabled;
    this.sfxVol = settings.sfxVolume;
    if (!this.sfxEnabled || this.sfxVol <= 0.005) {
      this.stopAmbience();
    } else if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(0.035 * this.getGain(), this.ctx.currentTime, 0.08);
    }
  }

  public setMasterMuted(muted: boolean) {
    this.sfxEnabled = !muted;
    if (muted) {
      this.stopAmbience();
    }
  }

  public isMasterMuted(): boolean {
    return !this.sfxEnabled || this.sfxVol <= 0.005;
  }

  private getGain(): number {
    if (!this.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.sfxVol));
  }

  private playImpulse(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 0.2,
    delay = 0
  ) {
    const vol = this.getGain() * gainScale;
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  private playNoiseSweep(
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainScale = 0.2,
    q = 2.0,
    delay = 0
  ) {
    const vol = this.getGain() * gainScale;
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public startAmbience(envId: string) {
    if (this.getGain() <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const targetCutoff =
      envId === 'cyber_planet'
        ? 480
        : envId === 'void_dimension' || envId === 'ai_metropolis'
          ? 260
          : 340;

    if (this.ambienceSource && this.ambienceFilter && this.ambienceGain) {
      this.ambienceActiveEnv = envId;
      this.ambienceFilter.frequency.setTargetAtTime(targetCutoff, ctx.currentTime, 0.6);
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(targetCutoff, ctx.currentTime);
    filter.Q.setValueAtTime(0.9, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.032 * this.getGain(), ctx.currentTime + 0.5);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambienceSource = src;
    this.ambienceFilter = filter;
    this.ambienceGain = gain;
    this.ambienceActiveEnv = envId;

    // Subtle non-musical outdoor bird/wind natural sound effects in valley/forest/coast sectors
    if (this.chirpTimer === null && typeof window !== 'undefined') {
      this.chirpTimer = window.setInterval(() => {
        if (!this.ambienceActiveEnv || this.getGain() <= 0.01) return;
        if (
          this.ambienceActiveEnv === 'neon_megacity' ||
          this.ambienceActiveEnv === 'lunar_colony' ||
          this.ambienceActiveEnv === 'cyber_planet'
        ) {
          if (Math.random() < 0.45) {
            const f = 2200 + Math.random() * 900;
            this.playNoiseSweep('bandpass', f, f * 1.15, 0.055, 0.018, 8.0);
          }
        }
      }, 3400);
    }
  }

  public stopAmbience() {
    this.ambienceActiveEnv = null;
    if (this.chirpTimer !== null && typeof window !== 'undefined') {
      clearInterval(this.chirpTimer);
      this.chirpTimer = null;
    }
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // ignore
      }
      this.ambienceSource = null;
    }
    if (this.ambienceFilter) {
      this.ambienceFilter.disconnect();
      this.ambienceFilter = null;
    }
    if (this.ambienceGain) {
      this.ambienceGain.disconnect();
      this.ambienceGain = null;
    }
  }

  public playClick() {
    this.playImpulse(980, 420, 0.028, 'triangle', 0.14);
  }

  public playFootstep(surface: 'asphalt' | 'metal' = 'asphalt') {
    if (surface === 'metal') {
      // Hollow metallic roof clack when running atop trucks & train cars
      this.playImpulse(240, 95, 0.045, 'triangle', 0.13);
      this.playNoiseSweep('bandpass', 1200, 620, 0.035, 0.08, 4.5);
    } else {
      // Crisp rubber sneaker on asphalt road
      this.playImpulse(138, 56, 0.036, 'sine', 0.1);
      this.playNoiseSweep('bandpass', 620, 290, 0.03, 0.06, 2.8);
    }
  }

  public playJumpPrep() {
    this.playNoiseSweep('lowpass', 480, 210, 0.045, 0.07, 1.5);
  }

  public playJump() {
    this.playNoiseSweep('bandpass', 380, 2200, 0.12, 0.17, 1.8);
    this.playImpulse(165, 430, 0.11, 'triangle', 0.16);
  }

  public playLand(surface: 'asphalt' | 'metal' = 'asphalt') {
    if (surface === 'metal') {
      this.playImpulse(190, 62, 0.08, 'triangle', 0.2);
      this.playNoiseSweep('bandpass', 1400, 420, 0.07, 0.14, 3.2);
    } else {
      this.playImpulse(115, 42, 0.075, 'sine', 0.18);
      this.playNoiseSweep('lowpass', 720, 180, 0.065, 0.12, 1.4);
    }
  }

  public playClimbOnto() {
    this.playImpulse(260, 120, 0.05, 'triangle', 0.15);
    this.playNoiseSweep('bandpass', 950, 1800, 0.07, 0.12, 2.5, 0.025);
  }

  public playLaneSwitch() {
    this.playNoiseSweep('bandpass', 520, 1400, 0.07, 0.14, 2.5);
  }

  public playHoverboardMove() {
    this.playImpulse(210, 340, 0.075, 'triangle', 0.11);
    this.playNoiseSweep('bandpass', 900, 1800, 0.07, 0.09, 4);
  }

  public playHoverboardJump() {
    this.playNoiseSweep('bandpass', 650, 2600, 0.13, 0.16, 2.5);
    this.playImpulse(220, 560, 0.12, 'sawtooth', 0.12);
  }

  public playHoverboardHumTick() {
    this.playImpulse(125, 118, 0.09, 'sine', 0.028);
  }

  public playSlide() {
    this.playNoiseSweep('bandpass', 1800, 360, 0.16, 0.2, 1.6);
  }

  public playCoin() {
    this.playImpulse(1480, 1920, 0.055, 'sine', 0.16);
  }

  public playKey() {
    this.playImpulse(740, 1180, 0.07, 'triangle', 0.18);
    this.playNoiseSweep('highpass', 2400, 3600, 0.04, 0.08, 2, 0.02);
  }

  public playLetter() {
    this.playImpulse(860, 1320, 0.06, 'sine', 0.16);
  }

  public playWordComplete() {
    this.playNoiseSweep('bandpass', 600, 2800, 0.18, 0.2, 2);
    this.playImpulse(240, 620, 0.14, 'triangle', 0.18);
  }

  public playPowerUp() {
    this.playNoiseSweep('bandpass', 500, 3200, 0.16, 0.18, 2.5);
    this.playImpulse(280, 760, 0.15, 'sine', 0.15);
  }

  public playHoverboardActivate() {
    this.playNoiseSweep('bandpass', 300, 2000, 0.18, 0.2, 2.2);
    this.playImpulse(150, 480, 0.17, 'sawtooth', 0.14);
  }

  public playHoverboardBreak() {
    this.playNoiseSweep('lowpass', 2200, 220, 0.2, 0.26, 1.5);
    this.playImpulse(280, 75, 0.18, 'sawtooth', 0.18);
  }

  public playCollision() {
    this.playNoiseSweep('lowpass', 1400, 140, 0.24, 0.3, 1.2);
    this.playImpulse(130, 38, 0.22, 'square', 0.24);
  }

  public playCrateLock() {
    this.playImpulse(520, 260, 0.045, 'square', 0.14);
    this.playNoiseSweep('highpass', 2200, 3400, 0.04, 0.09, 2.2);
  }

  public playCrateLidOpen() {
    this.playNoiseSweep('bandpass', 420, 1650, 0.24, 0.2, 1.6);
    this.playImpulse(180, 320, 0.18, 'triangle', 0.14);
  }

  public playCrateReveal() {
    this.playNoiseSweep('bandpass', 750, 3100, 0.22, 0.22, 2.4);
    this.playImpulse(320, 740, 0.16, 'sine', 0.16);
  }

  public playCrateCollect() {
    this.playImpulse(1040, 1040, 0.06, 'triangle', 0.16);
    this.playNoiseSweep('highpass', 2400, 3600, 0.04, 0.08, 2.0, 0.03);
  }

  public playCrateOpen() {
    this.playCrateLock();
    this.playNoiseSweep('bandpass', 900, 2600, 0.2, 0.2, 1.8, 0.05);
  }

  public playMissionComplete() {
    this.playImpulse(880, 880, 0.06, 'triangle', 0.16);
    this.playImpulse(880, 880, 0.08, 'triangle', 0.18, 0.08);
  }

  public playLevelUp() {
    this.playImpulse(920, 920, 0.055, 'triangle', 0.16);
    this.playImpulse(920, 920, 0.075, 'triangle', 0.18, 0.075);
  }

  public playPurchase() {
    this.playImpulse(1100, 1100, 0.045, 'triangle', 0.16);
    this.playNoiseSweep('highpass', 2800, 3800, 0.03, 0.08, 2, 0.03);
  }
}

export const audioManager = new AudioManager();
