/** Counts active practice time using a monotonic clock, independently of rendering. */
export class BankStopwatch {
  private elapsed: number;
  private startedAt: number | null = null;

  constructor(savedElapsedMs = 0) {
    this.elapsed = Math.max(0, savedElapsedMs);
  }

  read(now: number): number {
    return this.elapsed + (this.startedAt === null ? 0 : Math.max(0, now - this.startedAt));
  }

  setRunning(running: boolean, now: number): void {
    if (running === (this.startedAt !== null)) return;
    this.elapsed = this.read(now);
    this.startedAt = running ? now : null;
  }

  /** A later synced total must not move the clock backwards or count time twice. */
  mergeSaved(savedElapsedMs: number, now: number): void {
    this.elapsed = Math.max(this.read(now), savedElapsedMs);
    if (this.startedAt !== null) this.startedAt = now;
  }
}
