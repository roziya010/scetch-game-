// Synthesized Web Audio API sound effects for the Scratch-style space arcade game.

class SpaceAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startOffset = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public start() {
    this.playTone(392, 392, 0.09, 'triangle', 0.12, 0);
    this.playTone(523.25, 523.25, 0.09, 'triangle', 0.12, 0.08);
    this.playTone(659.25, 784, 0.16, 'triangle', 0.14, 0.16);
  }

  public starNormal() {
    this.playTone(660, 880, 0.11, 'sine', 0.13, 0);
    this.playTone(990, 1180, 0.09, 'triangle', 0.08, 0.05);
  }

  public starGolden() {
    const notes = [587.33, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.14, 'triangle', 0.12, idx * 0.055);
    });
  }

  public combo() {
    this.playTone(523.25, 659.25, 0.1, 'triangle', 0.13, 0);
    this.playTone(659.25, 880, 0.12, 'triangle', 0.13, 0.07);
    this.playTone(880, 1174.66, 0.18, 'sine', 0.14, 0.14);
  }

  public shieldPickup() {
    this.playTone(330, 660, 0.18, 'sine', 0.12, 0);
    this.playTone(495, 990, 0.22, 'triangle', 0.1, 0.06);
  }

  public shieldBlock() {
    this.playTone(480, 220, 0.16, 'square', 0.07, 0);
    this.playTone(720, 540, 0.2, 'triangle', 0.11, 0.04);
  }

  public hit() {
    this.playTone(170, 58, 0.26, 'sawtooth', 0.13, 0);
    this.playTone(110, 48, 0.22, 'square', 0.08, 0.03);
  }

  public speedUp() {
    this.playTone(440, 587.33, 0.12, 'triangle', 0.11, 0);
    this.playTone(587.33, 880, 0.16, 'triangle', 0.12, 0.1);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, 'triangle', 0.13, idx * 0.09);
    });
  }

  public gameOver() {
    const notes = [349.23, 311.13, 277.18, 220];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.94, 0.2, 'triangle', 0.12, idx * 0.11);
    });
  }
}

export const spaceAudio = new SpaceAudio();
