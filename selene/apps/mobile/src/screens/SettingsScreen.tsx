import React, { useState } from 'react';
import { Pressable, Share, Switch, Text, View } from 'react-native';
import { serialize, type Settings } from '@selene/core';
import { Card, CardHead, T, styles } from '../ui';
import { useStore } from '../store';

const GOALS: { value: Settings['goal']; label: string; blurb: string }[] = [
  { value: 'track', label: 'Understand my cycle', blurb: 'Balanced view of everything.' },
  { value: 'conceive', label: 'Trying to conceive', blurb: 'Fertile window and ovulation up front.' },
  { value: 'avoid', label: 'Avoiding pregnancy', blurb: 'Fertile days flagged for awareness only.' },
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
        title: 'Selene export',
        message: serialize({ version: 1, logs, settings, updatedAt: new Date().toISOString() }),
      });
    } catch {
      setMessage("Couldn't open the share sheet.");
    }
  };

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <CardHead title="What are you tracking for" />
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
        <CardHead title="Display" />
        <ToggleRow
          label="Show fertility estimates"
          value={settings.showFertility}
          onChange={(v) => setSettings({ showFertility: v })}
        />
        <ToggleRow
          label="Reduce motion"
          hint="Stills the background orb."
          value={settings.reducedMotion}
          onChange={(v) => setSettings({ reducedMotion: v })}
        />
        <ToggleRow
          label="Weeks start on Monday"
          value={settings.weekStart === 1}
          onChange={(v) => setSettings({ weekStart: v ? 1 : 0 })}
        />
      </Card>

      <Card>
        <CardHead title="Your data" aside={`${logs.length} days`} />
        <Text style={styles.small}>
          Stored only on this device. No account, no server. Deleting the app deletes your history, so
          export if it matters to you.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Export" onPress={exportData} />
          <Button
            label="Load sample history"
            onPress={() => {
              loadDemo();
              setMessage('Loaded nine cycles of sample history.');
            }}
          />
          <Button
            label={confirmClear ? 'Tap again to erase everything' : 'Clear all data'}
            danger
            onPress={() => {
              if (!confirmClear) return setConfirmClear(true);
              clearAll();
              setConfirmClear(false);
              setMessage('Everything cleared.');
            }}
          />
        </View>
        {message ? <Text style={[styles.small, { color: T.ink }]}>{message}</Text> : null}
      </Card>

      <Text style={[styles.footnote, { paddingHorizontal: 4 }]}>
        Selene estimates from your own history. It is not a medical device, not a diagnosis, and not a
        contraceptive method. Predicted fertile windows cannot rule out pregnancy. If your cycle changes
        sharply or something feels wrong, talk to a clinician.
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
