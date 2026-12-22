import rawDb from './database.json';
import rawPulse from './market_pulse.json';
import type { DatabasePayload, DataItem, ModuleMeta, MarketPulsePayload } from '../types';

export const db = rawDb as unknown as DatabasePayload;
export const marketPulse = rawPulse as unknown as MarketPulsePayload;

export const moduleById: Record<string, ModuleMeta> = Object.fromEntries(
  db.modules.map((m) => [m.id, m])
);

export const itemByUid: Record<string, DataItem> = Object.fromEntries(
  db.items.map((it) => [it.uid, it])
);

/**
 * 根据关联代码（如 '000300.SH'、'IF'、'510300.SH'、'VIX.GI'）智能匹配全库最相关的条目
 */
export function findItemByRelatedCode(rawCode: string): DataItem | undefined {
  const q = rawCode.trim().toLowerCase();
  if (!q) return undefined;
  const base = q.split('.')[0];

  let hit = db.items.find((it) => it.code.toLowerCase() === q);
  if (hit) return hit;

  hit = db.items.find((it) =>
    it.code
      .toLowerCase()
      .split(/[\/,\s()]+/)
      .some((tok) => tok === q || tok === base)
  );
  if (hit) return hit;

  return db.items.find(
    (it) =>
      it.code.toLowerCase().includes(q) ||
      it.name.toLowerCase().includes(q) ||
      (base.length >= 3 && it.code.toLowerCase().includes(base))
  );
}
