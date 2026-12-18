import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { ISODate } from '@selene/core';
import { Orb } from './gl/Orb';
import { THEMES } from './theme';
import { SPRING, Sheet } from './ui';
import { useStore } from './store';
import { Hero, TodayView } from './views/Today';
import { WheelView } from './views/Wheel';
import { LogView } from './views/LogView';
import { InsightsView } from './views/Insights';
import { ForecastView } from './views/Forecast';
import { SettingsPanel } from './views/Settings';

type Tab = 'today' | 'wheel' | 'log' | 'forecast' | 'insights';

const TABS: { id: Tab; label: string; glyph: string }[] = [
  { id: 'today', label: 'Сегодня', glyph: '◍' },
  { id: 'wheel', label: 'Цикл', glyph: '◎' },
  { id: 'log', label: 'Запись', glyph: '＋' },
  { id: 'forecast', label: 'Прогноз', glyph: '≋' },
  { id: 'insights', label: 'Данные', glyph: '◫' },
];

export function App() {
  const { prediction, settings, pulseToken, today } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [logDate, setLogDate] = useState<ISODate>(today);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // The chosen palette only shifts the neutral accent and ground; the phase
  // colours are fixed so a colour never changes meaning between themes.
  useEffect(() => {
    const theme = THEMES[settings.theme];
    const root = document.documentElement;
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--ground', theme.ground);
    root.style.setProperty('--surface', theme.surface);
  }, [settings.theme]);

  useEffect(() => {
    setLogDate((d) => (d > today ? today : d));
  }, [today]);

  const openLog = (date: ISODate) => {
    setLogDate(date);
    setTab('log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
      <Orb prediction={prediction} pulseToken={pulseToken} />
      <div className="vignette" aria-hidden="true" />

      <div className="shell">
        <aside className="rail">
          <Hero prediction={prediction} compact />
        </aside>

        <main className="column">
          <header
            className="row between"
            style={{ paddingTop: 'max(18px, env(safe-area-inset-top))' }}
          >
            <span className="eyebrow" style={{ letterSpacing: '0.32em' }}>
              MARINA
            </span>
            <button
              type="button"
              className="btn ghost"
              style={{ padding: '7px 12px', fontSize: 12 }}
              onClick={() => setSettingsOpen(true)}
            >
              Настройки
            </button>
          </header>

          {/* On narrow screens the hero lives at the top of the Today tab; on
              wide screens it is permanently in the left rail instead. */}
          {tab === 'today' ? (
            <div className="hero-mobile">
              <Hero prediction={prediction} />
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              className="stack"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === 'today' ? (
                <TodayView prediction={prediction} onLog={() => openLog(today)} />
              ) : null}
              {tab === 'wheel' ? <WheelView prediction={prediction} onPickDate={openLog} /> : null}
              {tab === 'log' ? <LogView date={logDate} onDateChange={setLogDate} /> : null}
              {tab === 'forecast' ? <ForecastView prediction={prediction} /> : null}
              {tab === 'insights' ? <InsightsView prediction={prediction} /> : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="nav" role="tablist" aria-label="Разделы">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="nav-item"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {tab === t.id ? (
              <motion.span layoutId="nav-pill" className="nav-pill" transition={SPRING} />
            ) : null}
            <span style={{ fontSize: 15, lineHeight: 1, fontFamily: 'var(--mono)' }}>{t.glyph}</span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>

      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} labelledBy="settings-title">
        <SettingsPanel onClose={() => setSettingsOpen(false)} />
      </Sheet>
    </MotionConfig>
  );
}
