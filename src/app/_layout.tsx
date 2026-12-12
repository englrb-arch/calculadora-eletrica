import '@/shared/config/env';
import '@/shared/lib/i18n';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ErrorBoundaryProps } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppProviders } from '@/bootstrap/AppProviders';
import { consoleLogger } from '@/shared/lib/logger';
import { colors, colorScheme, ErrorState, Screen } from '@/shared/ui';

/** Last line of defence for render errors anywhere in the app. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => consoleLogger.error('Unhandled render error', error), [error]);
  return (
    <Screen>
      <ErrorState
        error={error}
        // On the web a full reload also picks up the latest published version.
        onRetry={() => (Platform.OS === 'web' ? window.location.reload() : void retry())}
      />
    </Screen>
  );
}

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function tabIcon(name: IconName) {
  return function TabIcon({ focused, size }: { focused: boolean; size: number }) {
    const color = focused ? colors.primary : colors.textMuted;
    return <MaterialCommunityIcons name={name} color={color} size={size} />;
  };
}

const tabBarHeight = 58;

export default function RootLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <AppProviders>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontSize: 28, fontWeight: '800' },
          headerShadowVisible: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            // The default 48px bar leaves the label only 10px, clipping descenders (the "g" in
            // "Recargas"). Add the device's bottom inset so the bar still clears the home indicator.
            height: tabBarHeight + insets.bottom,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
          sceneStyle: { backgroundColor: colors.background },
        }}>
        <Tabs.Screen
          name="index"
          options={{ title: t('tabs.dashboard'), tabBarIcon: tabIcon('view-dashboard') }}
        />
        <Tabs.Screen
          name="recharges"
          options={{
            title: t('tabs.recharges'),
            tabBarIcon: tabIcon('ev-station'),
            // The recharges stack shows its own headers.
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="trip"
          options={{ title: t('tabs.trip'), tabBarIcon: tabIcon('map-marker-path') }}
        />
        <Tabs.Screen
          name="expenses"
          options={{
            title: t('tabs.expenses'),
            tabBarIcon: tabIcon('wallet'),
            // The expenses stack shows its own headers.
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: t('tabs.settings'), tabBarIcon: tabIcon('cog') }}
        />
        <Tabs.Screen
          name="recap"
          options={{
            title: t('game.recap.title'),
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="achievements"
          // A screen without a tab button: opened from the dashboard's level card.
          options={{
            title: t('game.achievementsScreen'),
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
      </Tabs>
    </AppProviders>
  );
}
