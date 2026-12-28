import type { EffectsTier } from '../config/graphics';

export class RenderBudget {
  private tier: EffectsTier;
  private average = 0;
  private seconds = 0;
  private samples = 0;
  private recovery = 0;

  constructor(private readonly ceiling: EffectsTier) {
    this.tier = ceiling;
  }

  update(
    dt: number,
    target: number,
  ): { tier: EffectsTier; scaleStep: number } | undefined {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 0.2) return;
    this.average = this.average ? this.average * 0.93 + dt * 0.07 : dt;
    this.seconds += dt;
    this.samples++;
    if (this.seconds < 1.65 || this.samples < 30) return;
    this.seconds = 0;
    this.samples = 0;
    if (this.average > target * 1.2) {
      this.recovery = 0;
      if (this.tier > 0) {
        this.tier = this.tier === 2 ? 1 : 0;
        return { tier: this.tier, scaleStep: 0 };
      }
      return { tier: this.tier, scaleStep: -0.12 };
    }
    if (this.average > target * 1.045) {
      this.recovery = 0;
      return;
    }
    if (++this.recovery < 3) return;
    this.recovery = 0;
    if (this.tier < this.ceiling) this.tier = this.tier === 0 ? 1 : 2;
    return { tier: this.tier, scaleStep: 0.065 };
  }
}
