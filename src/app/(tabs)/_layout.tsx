import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { C } from '../../ui/kit';

const icon = (emoji: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{emoji}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line, height: 62, paddingBottom: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: C.bg },
        headerTitleStyle: { fontWeight: '800', color: C.ink },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerTitle: 'ControleDoCorpo', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="diario" options={{ title: 'Diário', tabBarIcon: icon('📒') }} />
      <Tabs.Screen name="refeicoes" options={{ title: 'Refeições', tabBarIcon: icon('🍽️') }} />
      <Tabs.Screen name="compras" options={{ title: 'Compras', tabBarIcon: icon('🛒') }} />
      <Tabs.Screen name="treinos" options={{ title: 'Treinos', tabBarIcon: icon('🏋️') }} />
      <Tabs.Screen name="corpo" options={{ title: 'Corpo', headerTitle: 'Corpo e metas', tabBarIcon: icon('📐') }} />
    </Tabs>
  );
}
