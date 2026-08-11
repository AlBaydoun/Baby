import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_SETTINGS,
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

const STORAGE_KEY = 'selene.v1';

interface Store {
  ready: boolean;
  logs: DayLog[];
  settings: Settings;
  today: ISODate;
  prediction: Prediction;
  pulseToken: number;
  logFor(date: ISODate): DayLog;
  patchLog(date: ISODate, patch: Partial<DayLog>): void;
  setSettings(patch: Partial<Settings>): void;
  loadDemo(): void;
  clearAll(): void;
}

const Ctx = createContext<Store | null>(null);

/**
 * Same shape as the web store, backed by AsyncStorage instead of
 * localStorage. The prediction itself comes from `@selene/core`, so the phone
 * and the browser cannot drift apart in what they forecast.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SeleneData>(() => emptyData());
  const [ready, setReady] = useState(false);
  const [pulseToken, setPulseToken] = useState(0);
  const [today, setToday] = useState<ISODate>(() => todayISO());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loaded = emptyData();
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) loaded = deserialize(raw);
      } catch {
        // Corrupt or unreadable store: start clean rather than crash on launch.
      }
      if (cancelled) return;
      if (!loaded.logs.length) {
        loaded = {
          ...loaded,
          logs: generateDemoLogs(todayISO()),
          settings: { ...DEFAULT_SETTINGS, demo: true },
        };
      }
      setData(loaded);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist, debounced — symptom tapping is rapid-fire.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, serialize(data)).catch(() => {});
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [data, ready]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = todayISO();
      setToday((prev) => (prev === now ? prev : now));
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const prediction = useMemo(() => predict(data.logs, { today, horizon: 60 }), [data.logs, today]);

  const patchLog = useCallback((date: ISODate, patch: Partial<DayLog>) => {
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
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      logs: data.logs,
      settings: data.settings,
      today,
      prediction,
      pulseToken,
      logFor: (date) => getLog(data.logs, date) ?? { date },
      patchLog,
      setSettings: (patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      loadDemo: () =>
        setData((d) => ({ ...d, logs: generateDemoLogs(today), settings: { ...d.settings, demo: true } })),
      clearAll: () => setData((d) => ({ ...d, logs: [], settings: { ...d.settings, demo: false } })),
    }),
    [ready, data, today, prediction, pulseToken, patchLog],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
