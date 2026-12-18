import { useRef, useState } from 'react';
import { daysWord, toCsv, type Settings } from '@selene/core';
import { THEMES, type ThemeName } from '../theme';
import { useStore } from '../store';

const GOALS: { value: Settings['goal']; label: string; blurb: string }[] = [
  { value: 'track', label: 'Понимать свой цикл', blurb: 'Сбалансированный обзор всего.' },
  { value: 'conceive', label: 'Планирую беременность', blurb: 'Фертильное окно и овуляция на первом плане.' },
  { value: 'avoid', label: 'Избегаю беременности', blurb: 'Фертильные дни отмечены только для информации.' },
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
          Настройки
        </h2>
        <button type="button" className="btn ghost" style={{ padding: '6px 12px' }} onClick={onClose}>
          Готово
        </button>
      </div>

      <section>
        <p className="eyebrow" style={{ marginBottom: 10 }}>
          Для чего вы отслеживаете цикл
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
          Палитра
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
          Отображение
        </p>
        <div className="stack" style={{ gap: 8 }}>
          <ToggleRow
            label="Показывать оценку фертильности"
            hint="Фертильное окно, овуляция и шанс зачатия."
            value={settings.showFertility}
            onChange={(v) => setSettings({ showFertility: v })}
          />
          <ToggleRow
            label="Меньше движения"
            hint="Останавливает фон и заменяет анимацию плавным появлением."
            value={settings.reducedMotion}
            onChange={(v) => setSettings({ reducedMotion: v })}
          />
          <ToggleRow
            label="Неделя начинается с понедельника"
            value={settings.weekStart === 1}
            onChange={(v) => setSettings({ weekStart: v ? 1 : 0 })}
          />
        </div>
      </section>

      <section>
        <p className="eyebrow" style={{ marginBottom: 6 }}>
          Ваши данные
        </p>
        <p className="small" style={{ marginBottom: 12 }}>
          Записано {daysWord(logs.length)}, всё хранится только в этом браузере. Ничего не отправляется,
          аккаунта нет — поэтому очистка данных сайта удалит записи. Сделайте экспорт, если они важны.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => download('marina-export.json', exportJson(), 'application/json')}
          >
            Экспорт JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => download('marina-export.csv', toCsv(logs), 'text/csv')}
          >
            Экспорт CSV
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            Импорт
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
          Демо-данные
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => {
              loadDemo();
              setMessage('Загружено девять циклов демо-истории.');
            }}
          >
            Загрузить демо-историю
          </button>
          {confirmClear ? (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                clearAll();
                setConfirmClear(false);
                setMessage('Все данные удалены.');
              }}
            >
              Нажмите ещё раз, чтобы удалить всё
            </button>
          ) : (
            <button type="button" className="btn danger" onClick={() => setConfirmClear(true)}>
              Удалить все данные
            </button>
          )}
        </div>
      </section>

      <hr className="divider" />

      <section>
        <p className="footnote">
          Marina делает оценки по вашей собственной истории. Это не медицинское изделие, не диагноз и
          не метод контрацепции — прогноз фертильного окна не исключает беременность. Если цикл резко
          изменился, менструации прекратились, кровотечение необычно обильное или болезненное или
          просто что-то не так — обратитесь к врачу, а не к приложению.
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
