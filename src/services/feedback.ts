import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Uma vibração leve (uma única vez) */
export async function lightVibration() {
  try {
    if (Platform.OS === 'web') {
      (globalThis.navigator as Navigator | undefined)?.vibrate?.(60);
      return;
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // sem suporte a vibração: ignora
  }
}

const CHANNEL = 'rest-timer';
let ready: Promise<boolean> | null = null;

/** Prepara notificações locais (usadas quando o app está em segundo plano/tela bloqueada) */
export function setupNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(false);
  ready ??= (async () => {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
      });
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: 'Fim do descanso',
          // eslint-disable-next-line import/namespace
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 120], // uma vibração curta
          enableVibrate: true,
        });
      }
      const perm = await Notifications.getPermissionsAsync();
      if (perm.granted) return true;
      return (await Notifications.requestPermissionsAsync()).granted;
    } catch {
      return false;
    }
  })();
  return ready;
}

export async function scheduleRestEnd(endAt: number): Promise<string | undefined> {
  if (!(await setupNotifications())) return undefined;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Descanso concluído', body: 'Bora para a próxima série! 💪' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(endAt), channelId: CHANNEL },
    });
  } catch {
    return undefined;
  }
}

export async function cancelScheduled(id?: string) {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    /* ignora */
  }
}
