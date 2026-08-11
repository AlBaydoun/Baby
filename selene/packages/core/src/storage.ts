import { isValidISO } from './date';
import { Flow } from './types';
import type { DayLog, Intensity, ISODate } from './types';

export const SCHEMA_VERSION = 1;

export interface Settings {
  /** Display name, used only on-device. */
  name?: string;
  /** What the user is here for — changes emphasis, never hides data. */
  goal: 'track' | 'conceive' | 'avoid';
  theme: 'aurora' | 'ember' | 'moss' | 'noir';
  /** Show fertile-window and conception estimates. */
  showFertility: boolean;
  /** Cut all animation down to fades. */
  reducedMotion: boolean;
  /** Weekday the calendar starts on: 0 = Sunday, 1 = Monday. */
  weekStart: 0 | 1;
  /** Data is synthetic, generated for a first look. */
  demo: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  goal: 'track',
  theme: 'aurora',
  showFertility: true,
  reducedMotion: false,
  weekStart: 1,
  demo: false,
};

export interface SeleneData {
  version: number;
  logs: DayLog[];
  settings: Settings;
  updatedAt: string;
}

export function emptyData(): SeleneData {
  return {
    version: SCHEMA_VERSION,
    logs: [],
    settings: { ...DEFAULT_SETTINGS },
    updatedAt: new Date().toISOString(),
  };
}

/** Insert or replace the log for a date, keeping the array sorted. */
export function upsertLog(logs: readonly DayLog[], log: DayLog): DayLog[] {
  const rest = logs.filter((l) => l.date !== log.date);
  const next = isEmptyLog(log) ? rest : [...rest, log];
  return next.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function removeLog(logs: readonly DayLog[], date: ISODate): DayLog[] {
  return logs.filter((l) => l.date !== date);
}

export function getLog(logs: readonly DayLog[], date: ISODate): DayLog | undefined {
  return logs.find((l) => l.date === date);
}

/** A log with nothing in it should not be persisted. */
export function isEmptyLog(log: DayLog): boolean {
  const hasSymptoms = !!log.symptoms && Object.keys(log.symptoms).length > 0;
  return (
    !hasSymptoms &&
    log.flow === undefined &&
    log.mood === undefined &&
    log.energy === undefined &&
    log.bbt === undefined &&
    log.mucus === undefined &&
    log.lh === undefined &&
    log.sex === undefined &&
    log.sleepHours === undefined &&
    log.weightKg === undefined &&
    !log.notes
  );
}

export function toggleSymptom(log: DayLog, id: string, intensity: Intensity = 2): DayLog {
  const symptoms = { ...(log.symptoms ?? {}) };
  if (symptoms[id]) delete symptoms[id];
  else symptoms[id] = intensity;
  return { ...log, symptoms };
}

export function setSymptomIntensity(log: DayLog, id: string, intensity: Intensity): DayLog {
  return { ...log, symptoms: { ...(log.symptoms ?? {}), [id]: intensity } };
}

// ---------------------------------------------------------------------------
// Import / export
// ---------------------------------------------------------------------------

export function serialize(data: SeleneData): string {
  return JSON.stringify({ ...data, version: SCHEMA_VERSION }, null, 2);
}

/**
 * Parse a previously exported file.
 *
 * Validating rather than trusting: an export can be hand-edited, restored from
 * an older version, or simply be the wrong file. Anything unrecognised is
 * dropped instead of poisoning the model.
 */
export function deserialize(raw: string): SeleneData {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Not a Selene export.');
  const obj = parsed as Record<string, unknown>;
  const rawLogs = Array.isArray(obj.logs) ? obj.logs : [];

  const logs: DayLog[] = [];
  for (const entry of rawLogs) {
    const l = sanitizeLog(entry);
    if (l) logs.push(l);
  }
  logs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const settings: Settings = { ...DEFAULT_SETTINGS, ...(obj.settings as object | undefined) };
  return {
    version: SCHEMA_VERSION,
    logs,
    settings,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

function sanitizeLog(entry: unknown): DayLog | undefined {
  if (!entry || typeof entry !== 'object') return undefined;
  const e = entry as Record<string, unknown>;
  if (!isValidISO(e.date)) return undefined;

  const log: DayLog = { date: e.date };

  if (typeof e.flow === 'number' && e.flow >= 0 && e.flow <= 4) log.flow = e.flow as Flow;

  if (e.symptoms && typeof e.symptoms === 'object') {
    const symptoms: Record<string, Intensity> = {};
    for (const [k, v] of Object.entries(e.symptoms as Record<string, unknown>)) {
      const n = Number(v);
      if (n >= 1 && n <= 3) symptoms[k] = Math.round(n) as Intensity;
    }
    if (Object.keys(symptoms).length) log.symptoms = symptoms;
  }

  if (typeof e.mood === 'number' && e.mood >= -2 && e.mood <= 2) log.mood = Math.round(e.mood) as DayLog['mood'];
  if (typeof e.energy === 'number' && e.energy >= 1 && e.energy <= 5) log.energy = Math.round(e.energy) as DayLog['energy'];
  if (typeof e.bbt === 'number' && e.bbt > 30 && e.bbt < 45) log.bbt = e.bbt;
  if (typeof e.mucus === 'string' && ['dry', 'sticky', 'creamy', 'watery', 'eggwhite'].includes(e.mucus))
    log.mucus = e.mucus as DayLog['mucus'];
  if (e.lh === 'positive' || e.lh === 'negative') log.lh = e.lh;
  if (e.sex && typeof e.sex === 'object') {
    const s = e.sex as Record<string, unknown>;
    log.sex = { occurred: !!s.occurred, protected: s.protected === true ? true : undefined };
  }
  if (typeof e.sleepHours === 'number' && e.sleepHours >= 0 && e.sleepHours <= 24) log.sleepHours = e.sleepHours;
  if (typeof e.weightKg === 'number' && e.weightKg > 0 && e.weightKg < 400) log.weightKg = e.weightKg;
  if (typeof e.notes === 'string' && e.notes.trim()) log.notes = e.notes.slice(0, 2000);

  return isEmptyLog(log) ? undefined : log;
}

/** Merge two log sets, preferring `incoming` on date collisions. */
export function mergeLogs(existing: readonly DayLog[], incoming: readonly DayLog[]): DayLog[] {
  const byDate = new Map<ISODate, DayLog>();
  for (const l of existing) byDate.set(l.date, l);
  for (const l of incoming) byDate.set(l.date, l);
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Flat CSV of every logged day — one row per day, symptoms comma-joined. */
export function toCsv(logs: readonly DayLog[]): string {
  const header = [
    'date', 'flow', 'symptoms', 'mood', 'energy', 'bbt', 'mucus', 'lh', 'sleep_hours', 'weight_kg', 'notes',
  ];
  const rows = logs.map((l) => [
    l.date,
    l.flow ?? '',
    Object.entries(l.symptoms ?? {}).map(([k, v]) => `${k}:${v}`).join(' '),
    l.mood ?? '',
    l.energy ?? '',
    l.bbt ?? '',
    l.mucus ?? '',
    l.lh ?? '',
    l.sleepHours ?? '',
    l.weightKg ?? '',
    (l.notes ?? '').replace(/"/g, '""'),
  ]);
  return [header, ...rows]
    .map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${c}"` : String(c))).join(','))
    .join('\n');
}
