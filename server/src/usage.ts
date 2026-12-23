import { DurableObject } from 'cloudflare:workers';

const TWO_DAYS = 2 * 86_400_000;

/** Counts one day's scans. There is one of these per UTC day, and it erases itself after two. */
export class Usage extends DurableObject {
  /** Counts a scan, or returns false when a limit is reached. */
  async take(address: string, limit: number, limitPerAddress: number): Promise<boolean> {
    const { storage } = this.ctx;
    const key = `address:${address}`;
    const total = (await storage.get<number>('total')) ?? 0;
    const own = (await storage.get<number>(key)) ?? 0;
    if (total >= limit || own >= limitPerAddress) return false;
    if (total === 0) await storage.setAlarm(Date.now() + TWO_DAYS);
    await storage.put({ total: total + 1, [key]: own + 1 });
    return true;
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
