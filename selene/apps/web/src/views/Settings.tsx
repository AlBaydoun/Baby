import { useRef, useState } from 'react';
import { toCsv, type Settings } from '@selene/core';
import { THEMES, type ThemeName } from '../theme';
import { useStore } from '../store';

const GOALS: { value: Settings['goal']; label: string; blurb: string }[] = [
  { value: 'track', label: 'Understand my cycle', blurb: 'Balanced view of everything.' },
  { value: 'conceive', label: 'Trying to conceive', blurb: 'Fertile window and ovulation up front.' },
  { value: 'avoid', label: 'Avoiding pregnancy', blurb: 'Fertile days flagged for awareness only.' },
];

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { settings, setSettings, logs, exportJson, importJson, loadDemo, clearAll } = useStore();
  const [message, setMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="row between">
        <h2 className="h2" id="settings-title">
          Settings
        </h2>
        <button type="button" className="btn ghost" style={{ padding: '6px 12px' }} onClick={onClose}>
          Done
        </button>
      </div>

      <section>
        <p className="eyebrow" style={{ marginBottom: 10 }}>
          What are you tracking for
        </p>
        <div className="stack" style={{ gap: 8 }}>
          {GOALS.map((g) => (
            <button
              key={g.value}
              type="button"
              className="chip"
              aria-pressed={settings.goal === g.value}
              onClick={() => setSettings({ goal: g.value })}
              style={{
                justifyContent: 'flex-start',
                borderRadius: 12,
                padding: '12px 14px',
                textAlign: 'left',
                ['--chip-color' as string]: 'var(--accent)',
              }}
            >
              <span style={{ display: 'grid', gap: 2 }}>
                <span style={{ fontSize: 14 }}>{g.label}</span>
                <span className="small">{g.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="eyebrow" style={{ marginBottom: 10 }}>
          Palette
        </p>
        <div className="chip-grid">
          {(Object.keys(THEMES) as ThemeName[]).map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              aria-pressed={settings.theme === t}
              onClick={() => setSettings({ theme: t })}
              style={{ ['--chip-color' as string]: THEMES[t].accent }}
            >
              <span
                className="swatch"
                style={{
                  background: `linear-gradient(135deg, ${THEMES[t].accent}, ${THEMES[t].surface})`,
                  width: 12,
                  height: 12,
                  borderRadius: 4,
                }}
              />
              {THEMES[t].label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="eyebrow" style={{ marginBottom: 10 }}>
          Display
        </p>
        <div className="stack" style={{ gap: 8 }}>
          <ToggleRow
            label="Show fertility estimates"
            hint="Fertile window, ovulation and conception odds."
            value={settings.showFertility}
            onChange={(v) => setSettings({ showFertility: v })}
          />
          <ToggleRow
            label="Reduce motion"
            hint="Stills the background and cuts animation to fades."
            value={settings.reducedMotion}
            onChange={(v) => setSettings({ reducedMotion: v })}
          />
          <ToggleRow
            label="Weeks start on Monday"
            value={settings.weekStart === 1}
            onChange={(v) => setSettings({ weekStart: v ? 1 : 0 })}
          />
        </div>
      </section>

      <section>
        <p className="eyebrow" style={{ marginBottom: 6 }}>
          Your data
        </p>
        <p className="small" style={{ marginBottom: 12 }}>
          {logs.length} days recorded, stored only in this browser. Nothing is uploaded and there is no
          account — which also means clearing site data deletes it, so export if it matters to you.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => download('selene-export.json', exportJson(), 'application/json')}
          >
            Export JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => download('selene-export.csv', toCsv(logs), 'text/csv')}
          >
            Export CSV
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const result = importJson(await file.text());
              setMessage(result.message);
              e.target.value = '';
            }}
          />
        </div>
        {message ? (
          <p className="small" style={{ marginTop: 10, color: 'var(--ink)' }}>
            {message}
          </p>
        ) : null}
      </section>

      <section>
        <p className="eyebrow" style={{ marginBottom: 10 }}>
          Sample data
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => {
              loadDemo();
              setMessage('Loaded nine cycles of sample history.');
            }}
          >
            Load sample history
          </button>
          {confirmClear ? (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                clearAll();
                setConfirmClear(false);
                setMessage('Everything cleared.');
              }}
            >
              Tap again to erase everything
            </button>
          ) : (
            <button type="button" className="btn danger" onClick={() => setConfirmClear(true)}>
              Clear all data
            </button>
          )}
        </div>
      </section>

      <hr className="divider" />

      <section>
        <p className="footnote">
          Selene estimates from your own history. It is not a medical device, not a diagnosis, and not
          a contraceptive method — predicted fertile windows cannot rule out pregnancy. If your cycle
          changes sharply, your period stops, bleeding is unusually heavy or painful, or something
          simply feels wrong, talk to a clinician rather than an app.
        </p>
      </section>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="row between"
      style={{
        width: '100%',
        gap: 14,
        padding: '12px 14px',
        borderRadius: 12,
        border: '1px solid var(--hairline)',
        background: 'rgba(255,255,255,0.025)',
        textAlign: 'left',
      }}
    >
      <span style={{ display: 'grid', gap: 2 }}>
        <span style={{ fontSize: 14 }}>{label}</span>
        {hint ? <span className="small">{hint}</span> : null}
      </span>
      <span
        style={{
          flex: 'none',
          width: 42,
          height: 24,
          borderRadius: 999,
          background: value ? 'var(--accent)' : 'var(--surface-3)',
          position: 'relative',
          transition: 'background 200ms',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 3,
            left: value ? 21 : 3,
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: value ? '#0a0b12' : 'var(--ink-2)',
            transition: 'left 200ms cubic-bezier(0.22,1,0.36,1)',
          }}
        />
      </span>
    </button>
  );
}
