import type { Stage } from "./story";

/** Quiet synthesized wind; created only after the player enables sound. */
export class PrologueAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private wind: AudioBufferSourceNode | null = null;
  private enabled = false;
  private paused = false;
  private stage: Stage = "title";

  async setEnabled(value: boolean): Promise<boolean> {
    if (!value) { this.enabled = false; this.updateVolume(); return true; }
    try {
      if (!this.context) this.create();
      await this.context!.resume();
      this.enabled = true;
      this.updateVolume();
      return true;
    } catch {
      this.enabled = false;
      this.updateVolume();
      return false;
    }
  }

  setPaused(value: boolean): void { this.paused = value; this.updateVolume(); }

  setStage(value: Stage): void {
    if (this.stage === value) return;
    this.stage = value;
    if (["watch", "shatter", "risen"].includes(value)) this.tone(value === "shatter" ? 147 : 110, 1.5);
    if (value === "ending") this.tone(165, 2.6);
  }

  advance(): void { this.tone(294, 0.1, 0.07); }

  destroy(): void {
    this.enabled = false;
    this.wind?.stop();
    void this.context?.close().catch(() => undefined);
    this.wind = null;
    this.context = null;
    this.master = null;
  }

  private create(): void {
    if (!window.AudioContext) throw new Error("Audio is unavailable");
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    const buffer = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let slow = 0;
    for (let index = 0; index < samples.length; index++) {
      slow = (slow + (Math.random() * 2 - 1) * 0.025) / 1.025;
      samples[index] = slow * 2.8;
    }
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.4;
    this.wind = context.createBufferSource();
    this.wind.buffer = buffer;
    this.wind.loop = true;
    this.wind.connect(filter);
    filter.connect(this.master);
    this.wind.start();
  }

  private updateVolume(): void {
    if (!this.context || !this.master) return;
    this.master.gain.setTargetAtTime(this.enabled && !this.paused ? 0.25 : 0, this.context.currentTime, 0.18);
  }

  private tone(frequency: number, duration: number, level = 0.13): void {
    if (!this.enabled || this.paused || !this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.96, now + duration);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(level, now + Math.min(duration / 4, 0.2));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
    oscillator.addEventListener("ended", () => { oscillator.disconnect(); envelope.disconnect(); }, { once: true });
  }
}
