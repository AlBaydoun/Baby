import React, { useState } from 'react';
import { Pressable, Share, Switch, Text, View } from 'react-native';
import { daysWord, serialize, type Settings } from '@selene/core';
import { Card, CardHead, T, styles } from '../ui';
import { useStore } from '../store';

const GOALS: { value: Settings['goal']; label: string; blurb: string }[] = [
  { value: 'track', label: 'Понимать свой цикл', blurb: 'Сбалансированный обзор всего.' },
  { value: 'conceive', label: 'Планирую беременность', blurb: 'Фертильное окно и овуляция на первом плане.' },
  { value: 'avoid', label: 'Избегаю беременности', blurb: 'Фертильные дни отмечены только для информации.' },
];

export function SettingsScreen() {
  const { settings, setSettings, logs, loadDemo, clearAll } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const exportData = async () => {
    try {
      // The share sheet lets the user save to Files, AirDrop it to a Mac, or
      // mail it to themselves — no file-system permission needed.
      await Share.share({
        title: 'Экспорт Marina',
        message: serialize({ version: 1, logs, settings, updatedAt: new Date().toISOString() }),
      });
    } catch {
      setMessage('Не удалось открыть меню «Поделиться».');
    }
  };

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <CardHead title="Для чего вы отслеживаете цикл" />
        <View style={{ gap: 8 }}>
          {GOALS.map((g) => {
            const active = settings.goal === g.value;
            return (
              <Pressable
                key={g.value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSettings({ goal: g.value })}
                style={{
                  padding: 13,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: active ? T.accent : T.hairline,
                  backgroundColor: active ? T.accent + '22' : 'rgba(255,255,255,0.025)',
                  gap: 2,
                }}
              >
                <Text style={{ fontSize: 14, color: T.ink }}>{g.label}</Text>
                <Text style={styles.small}>{g.blurb}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <CardHead title="Отображение" />
        <ToggleRow
          label="Показывать оценку фертильности"
          value={settings.showFertility}
          onChange={(v) => setSettings({ showFertility: v })}
        />
        <ToggleRow
          label="Меньше движения"
          hint="Останавливает анимацию фона."
          value={settings.reducedMotion}
          onChange={(v) => setSettings({ reducedMotion: v })}
        />
        <ToggleRow
          label="Неделя начинается с понедельника"
          value={settings.weekStart === 1}
          onChange={(v) => setSettings({ weekStart: v ? 1 : 0 })}
        />
      </Card>

      <Card>
        <CardHead title="Ваши данные" aside={`записано: ${daysWord(logs.length)}`} />
        <Text style={styles.small}>
          Хранится только на этом устройстве. Без аккаунта и без сервера. Удаление приложения удалит
          историю, поэтому сделайте экспорт, если она важна.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Экспорт" onPress={exportData} />
          <Button
            label="Загрузить демо-историю"
            onPress={() => {
              loadDemo();
              setMessage('Загружено девять циклов демо-истории.');
            }}
          />
          <Button
            label={confirmClear ? 'Нажмите ещё раз, чтобы удалить всё' : 'Удалить все данные'}
            danger
            onPress={() => {
              if (!confirmClear) return setConfirmClear(true);
              clearAll();
              setConfirmClear(false);
              setMessage('Все данные удалены.');
            }}
          />
        </View>
        {message ? <Text style={[styles.small, { color: T.ink }]}>{message}</Text> : null}
      </Card>

      <Text style={[styles.footnote, { paddingHorizontal: 4 }]}>
        Marina делает оценки по вашей собственной истории. Это не медицинское изделие, не диагноз и не
        метод контрацепции — прогноз фертильного окна не исключает беременность. Если цикл резко
        изменился или что-то не так, обратитесь к врачу.
      </Text>
    </View>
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
    <View style={[styles.row, styles.between, { paddingVertical: 4 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 14, color: T.ink }}>{label}</Text>
        {hint ? <Text style={styles.small}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: T.surface3, true: T.accent }}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Button({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 11,
        paddingHorizontal: 15,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: danger ? T.attention + '55' : T.hairline,
        backgroundColor: 'rgba(255,255,255,0.04)',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontSize: 14, fontWeight: '600', color: danger ? T.attention : T.ink }}>{label}</Text>
    </Pressable>
  );
}
