import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useApp, useHydrated } from '../data/store';
import { C, Loading, Screen } from '../ui/kit';

function Gate() {
  const hydrated = useHydrated();
  const onboarded = useApp((s) => s.onboarded);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) router.replace('/onboarding');
  }, [hydrated, onboarded, segments, router]);

  if (!hydrated) {
    return (
      <Screen scroll={false} style={{ justifyContent: 'center' }}>
        <Loading label="Carregando seus dados…" />
      </Screen>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: C.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="pet" options={{ title: 'Seu bichinho', presentation: 'modal' }} />
      <Stack.Screen name="scanner" options={{ title: 'Ler código' }} />
      <Stack.Screen name="foto" options={{ title: 'Foto da refeição' }} />
      <Stack.Screen name="revisao" options={{ title: 'Revisar antes de salvar' }} />
      <Stack.Screen name="aprenda/[id]" options={{ title: 'Aprenda o movimento', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Gate />
    </SafeAreaProvider>
  );
}
