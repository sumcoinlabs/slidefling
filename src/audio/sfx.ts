export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wind: { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
  private stretch: { osc: OscillatorNode; gain: GainNode } | null = null;
  muted = false;

  unlock(): void {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.22;
    if (muted) {
      this.stopWind();
      this.stopStretch();
    }
  }

  click(): void {
    this.blip(520, 0.06, "triangle", 0.18);
  }

  deny(): void {
    this.blip(160, 0.12, "square", 0.12);
  }

  launch(): void {
    this.stopStretch();
    this.noiseBurst(0.28, 900, 0.28);
    this.blip(180, 0.18, "sawtooth", 0.16);
  }

  ring(): void {
    this.blip(740, 0.08, "sine", 0.2);
    this.blip(980, 0.12, "triangle", 0.14, 0.05);
  }

  bump(): void {
    this.noiseBurst(0.16, 280, 0.22);
    this.blip(110, 0.1, "square", 0.12);
  }

  land(): void {
    this.noiseBurst(0.22, 420, 0.2);
    this.blip(140, 0.16, "triangle", 0.14);
  }

  upgrade(): void {
    this.blip(420, 0.08, "triangle", 0.16);
    this.blip(640, 0.1, "triangle", 0.16, 0.07);
    this.blip(860, 0.14, "sine", 0.14, 0.14);
  }

  coin(): void {
    this.blip(880, 0.07, "square", 0.1);
    this.blip(1180, 0.1, "square", 0.08, 0.05);
  }

  boost(): void {
    this.noiseBurst(0.35, 1400, 0.24);
    this.blip(240, 0.22, "sawtooth", 0.12);
  }

  finish(): void {
    this.blip(523, 0.12, "triangle", 0.16);
    this.blip(659, 0.12, "triangle", 0.16, 0.1);
    this.blip(784, 0.18, "triangle", 0.16, 0.2);
    this.blip(1046, 0.28, "sine", 0.14, 0.32);
  }

  setStretch(amount: number): void {
    if (this.muted || amount <= 0.02) {
      this.stopStretch();
      return;
    }
    const ctx = this.ensure();
    if (!this.stretch) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 90;
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(this.master!);
      osc.start();
      this.stretch = { osc, gain };
    }
    this.stretch.osc.frequency.setTargetAtTime(90 + amount * 160, ctx.currentTime, 0.04);
    this.stretch.gain.gain.setTargetAtTime(0.04 + amount * 0.05, ctx.currentTime, 0.04);
  }

  setWind(speed: number, flying: boolean): void {
    if (this.muted || !flying || speed < 2) {
      this.stopWind();
      return;
    }
    const ctx = this.ensure();
    if (!this.wind) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 70;
      filter.type = "bandpass";
      filter.frequency.value = 600;
      filter.Q.value = 0.7;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master!);
      osc.start();
      this.wind = { osc, gain, filter };
    }
    const t = Math.min(1, speed / 40);
    this.wind.gain.gain.setTargetAtTime(0.03 + t * 0.08, ctx.currentTime, 0.08);
    this.wind.filter.frequency.setTargetAtTime(400 + t * 1400, ctx.currentTime, 0.08);
  }

  stopWind(): void {
    if (!this.wind || !this.ctx) return;
    this.wind.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  private stopStretch(): void {
    if (!this.stretch || !this.ctx) return;
    this.stretch.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private blip(freq: number, dur: number, type: OscillatorType, gainValue: number, delay = 0): void {
    if (this.muted) return;
    const ctx = this.ensure();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private noiseBurst(dur: number, cutoff: number, gainValue: number): void {
    if (this.muted) return;
    const ctx = this.ensure();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    src.start();
  }
}
