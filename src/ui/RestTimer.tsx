import { useEffect, useState } from 'react';
import { Animated, AppState, Platform, StyleSheet, Text, View } from 'react-native';
import * as T from '../core/restTimer';
import { useApp } from '../data/store';
import { cancelScheduled, lightVibration, scheduleRestEnd } from '../services/feedback';
import { Button, C, Row } from './kit';
import { useNow } from './pets/usePet';

let notifId: string | undefined;

/** Inicia (ou reinicia) o descanso. Agenda notificação para tocar mesmo com a tela bloqueada. */
export async function startRest(seconds: number) {
  await cancelScheduled(notifId);
  const t = T.startTimer(seconds, Date.now());
  useApp.getState().patch({ restTimer: t });
  notifId = await scheduleRestEnd(t.endAt);
}

export async function stopRest() {
  await cancelScheduled(notifId);
  notifId = undefined;
  useApp.getState().patch({ restTimer: null });
}

/**
 * Cartão do cronômetro. O tempo vem sempre de endAt − Date.now(),
 * então continua certo após bloqueio de tela, troca de app ou reinício.
 */
export function RestTimerCard() {
  const timer = useApp((s) => s.restTimer);
  const patch = useApp((s) => s.patch);
  const now = useNow(250).getTime();
  const [blink] = useState(() => new Animated.Value(1));

  // ao voltar do segundo plano, força atualização imediata
  useEffect(() => {
    const sub = AppState.addEventListener('change', () => patch({ restTimer: useApp.getState().restTimer }));
    return () => sub.remove();
  }, [patch]);

  useEffect(() => {
    if (!timer || !T.shouldSignal(timer, now)) return;
    patch({ restTimer: { ...timer, signaled: true } });
    // vibra uma vez; se acabou com o app em segundo plano, a notificação já vibrou
    const late = now - timer.endAt > 2000;
    if (!late || Platform.OS === 'web' || !notifId) void lightVibration();
    notifId = undefined;
    blink.setValue(1);
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.25, duration: 220, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(blink, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== 'web' }),
      ]),
      { iterations: 5 },
    ).start();
  }, [timer, now, patch, blink]);

  if (!timer) return null;
  const done = T.isDone(timer, now);
  const paused = timer.pausedRemainingMs != null;
  const rem = T.remainingMs(timer, now);
  const p = Math.min(1, T.progress(timer, now));

  return (
    <Animated.View style={[st.card, { backgroundColor: done ? C.green : C.ink, opacity: done ? blink : 1 }]}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={st.label}>{done ? 'Descanso concluído!' : paused ? 'Pausado' : 'Descansando'}</Text>
          <Text style={st.clock}>{done ? 'Bora! 💪' : T.fmtClock(rem)}</Text>
        </View>
        <Row gap={6}>
          {!done ? (
            <>
              <Button small kind="soft" title="+15s" onPress={() => patch({ restTimer: T.addSeconds(timer, 15, Date.now()) })} />
              <Button
                small
                kind="soft"
                title={paused ? '▶' : '❚❚'}
                onPress={() => {
                  const next = paused ? T.resume(timer, Date.now()) : T.pause(timer, Date.now());
                  patch({ restTimer: next });
                  void cancelScheduled(notifId).then(async () => {
                    notifId = paused ? await scheduleRestEnd(next.endAt) : undefined;
                  });
                }}
              />
            </>
          ) : null}
          <Button small kind="soft" title="✕" onPress={() => void stopRest()} />
        </Row>
      </Row>
      <View style={st.track}>
        <View style={[st.fill, { width: `${p * 100}%` }]} />
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 10 },
  label: { color: '#fff', opacity: 0.85, fontWeight: '700' },
  clock: { color: '#fff', fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#fff' },
});
