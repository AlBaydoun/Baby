import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ISODate } from '@selene/core';
import { Orb } from './Orb';
import { StoreProvider, useStore } from './store';
import { T, styles } from './ui';
import { Hero, TodayScreen } from './screens/TodayScreen';
import { CycleScreen } from './screens/CycleScreen';
import { LogScreen } from './screens/LogScreen';
import { ForecastScreen } from './screens/ForecastScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

type Tab = 'today' | 'cycle' | 'log' | 'ahead' | 'data' | 'settings';

const TABS: { id: Tab; label: string; glyph: string }[] = [
  { id: 'today', label: 'Сегодня', glyph: '◍' },
  { id: 'cycle', label: 'Цикл', glyph: '◎' },
  { id: 'log', label: 'Запись', glyph: '＋' },
  { id: 'ahead', label: 'Прогноз', glyph: '≋' },
  { id: 'data', label: 'Данные', glyph: '◫' },
];

/** Width at which the layout splits into a pinned hero pane and a content
 *  pane: every iPad in portrait, and the larger iPhones in landscape. */
const WIDE = 700;

function Shell() {
  const { ready, prediction, pulseToken, today, settings } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const [tab, setTab] = useState<Tab>('today');
  const [logDate, setLogDate] = useState<ISODate>(today);

  useEffect(() => {
    setLogDate((d) => (d > today ? today : d));
  }, [today]);

  const openLog = (date: ISODate) => {
    setLogDate(date);
    setTab('log');
  };

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: T.ground, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={T.accent} />
      </View>
    );
  }

  const content = (
    <>
      {tab === 'today' ? (
        <TodayScreen prediction={prediction} onLog={() => openLog(today)} showHero={!wide} />
      ) : null}
      {tab === 'cycle' ? <CycleScreen prediction={prediction} onPickDate={openLog} /> : null}
      {tab === 'log' ? <LogScreen date={logDate} onDateChange={setLogDate} /> : null}
      {tab === 'ahead' ? <ForecastScreen prediction={prediction} /> : null}
      {tab === 'data' ? <InsightsScreen prediction={prediction} /> : null}
      {tab === 'settings' ? <SettingsScreen /> : null}
    </>
  );

  const header = (
    <View style={[styles.row, styles.between, { marginBottom: 8 }]}>
      <Text style={[styles.eyebrow, { letterSpacing: 4 }]}>MARINA</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Настройки"
        onPress={() => setTab(tab === 'settings' ? 'today' : 'settings')}
        style={[styles.chip, { paddingVertical: 7 }]}
      >
        <Text style={{ fontSize: 12, fontWeight: '600', color: T.ink }}>
          {tab === 'settings' ? 'Готово' : 'Настройки'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: T.ground }}>
      {/* On iPhone the orb fills the screen behind everything; on iPad it lives
          in the hero pane so it sits inside the ring rather than behind cards. */}
      {wide ? null : <Orb prediction={prediction} pulseToken={pulseToken} still={settings.reducedMotion} />}

      {wide ? (
        // iPad: the ring stays pinned on the left so the current state is
        // always in view, and the right pane scrolls the active tab.
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            paddingTop: insets.top,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            maxWidth: 1240,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View
            style={{
              width: Math.min(400, width * 0.4),
              justifyContent: 'center',
              paddingBottom: 80,
              overflow: 'hidden',
            }}
          >
            <Orb prediction={prediction} pulseToken={pulseToken} still={settings.reducedMotion} />
            <Hero prediction={prediction} size={Math.min(300, width * 0.3)} />
          </View>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: insets.bottom + 110 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ maxWidth: 640, width: '100%' }}>
              {header}
              {content}
            </View>
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 100,
          }}
          showsVerticalScrollIndicator={false}
        >
          {header}
          {content}
        </ScrollView>
      )}

      <View
        style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 12, alignItems: 'center' }}
        pointerEvents="box-none"
      >
        <View
          style={{
            flexDirection: 'row',
            padding: 5,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: T.hairline,
            backgroundColor: 'rgba(10,11,20,0.92)',
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setTab(t.id)}
                style={{
                  width: wide ? 84 : 64,
                  paddingVertical: 8,
                  alignItems: 'center',
                  gap: 3,
                  borderRadius: 999,
                  backgroundColor: active ? 'rgba(255,255,255,0.09)' : 'transparent',
                }}
              >
                <Text style={{ fontFamily: T.mono, fontSize: 15, color: active ? T.ink : T.ink3 }}>{t.glyph}</Text>
                <Text
                  style={{
                    fontFamily: T.mono,
                    fontSize: 9,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    color: active ? T.ink : T.ink3,
                  }}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={T.ground} />
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
