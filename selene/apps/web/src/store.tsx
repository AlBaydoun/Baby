import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SETTINGS,
  daysWord,
  deserialize,
  emptyData,
  generateDemoLogs,
  getLog,
  predict,
  serialize,
  todayISO,
  upsertLog,
  type DayLog,
  type ISODate,
  type Prediction,
  type SeleneData,
  type Settings,
} from '@selene/core';

const STORAGE_KEY = 'marina.v1';

interface Store {
  logs: DayLog[];
  settings: Settings;
  today: ISODate;
  prediction: Prediction;
  /** Bumped whenever a log is written — the orb listens for this. */
  pulseToken: number;
  logFor(date: ISODate): DayLog;
  saveLog(log: DayLog): void;
  patchLog(date: ISODate, patch: Partial<DayLog>): void;
  setSettings(patch: Partial<Settings>): void;
  loadDemo(): void;
  clearAll(): void;
  importJson(raw: string): { ok: boolean; message: string };
  exportJson(): string;
}

const Ctx = createContext<Store | null>(null);

function read(): SeleneData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return deserialize(raw);
  } catch {
    // A corrupt or foreign payload should never brick the app; start clean and
    // let the user re-import if they have a file.
    return emptyData();
  }
}

function write(data: SeleneData) {
  try {
    localStorage.setItem(STORAGE_KEY, serialize(data));
  } catch {
    /* private mode, quota — the app still works for this session */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SeleneData>(() => {
    const existing = read();
    if (existing.logs.length) return existing;
    // First run: seed a realistic history so every chart has something to
    // show. Clearly marked as sample data, and one tap to wipe.
    return {
      ...existing,
      logs: generateDemoLogs(todayISO()),
      settings: { ...DEFAULT_SETTINGS, demo: true },
    };
  });
  const [pulseToken, setPulseToken] = useState(0);
  const [today, setToday] = useState<ISODate>(() => todayISO());

  // Persist, debounced — logging is a rapid-fire interaction.
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => write(data), 220);
    return () => window.clearTimeout(timer.current);
  }, [data]);

  // Roll the date over if the app is left open past midnight.
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = todayISO();
      setToday((prev) => (prev === now ? prev : now));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const prediction = useMemo(
    () => predict(data.logs, { today, horizon: 60 }),
    [data.logs, today],
  );

  const saveLog = useCallback((log: DayLog) => {
    setData((d) => ({
      ...d,
      logs: upsertLog(d.logs, log),
      settings: { ...d.settings, demo: false },
      updatedAt: new Date().toISOString(),
    }));
    setPulseToken((t) => t + 1);
  }, []);

  const patchLog = useCallback(
    (date: ISODate, patch: Partial<DayLog>) => {
      setData((d) => {
        const existing = getLog(d.logs, date) ?? { date };
        return {
          ...d,
          logs: upsertLog(d.logs, { ...existing, ...patch, date }),
          settings: { ...d.settings, demo: false },
          updatedAt: new Date().toISOString(),
        };
      });
      setPulseToken((t) => t + 1);
    },
    [],
  );

  const value: Store = useMemo(
    () => ({
      logs: data.logs,
      settings: data.settings,
      today,
      prediction,
      pulseToken,
      logFor: (date) => getLog(data.logs, date) ?? { date },
      saveLog,
      patchLog,
      setSettings: (patch) =>
        setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      loadDemo: () =>
        setData((d) => ({
          ...d,
          logs: generateDemoLogs(today),
          settings: { ...d.settings, demo: true },
        })),
      clearAll: () =>
        setData((d) => ({ ...d, logs: [], settings: { ...d.settings, demo: false } })),
      importJson: (raw) => {
        try {
          const next = deserialize(raw);
          if (!next.logs.length) return { ok: false, message: 'В этом файле нет записанных дней.' };
          setData({ ...next, settings: { ...next.settings, demo: false } });
          return { ok: true, message: `Импортировано: ${daysWord(next.logs.length)}.` };
        } catch {
          return { ok: false, message: 'Этот файл не является экспортом Marina.' };
        }
      },
      exportJson: () => serialize(data),
    }),
    [data, today, prediction, pulseToken, saveLog, patchLog],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
