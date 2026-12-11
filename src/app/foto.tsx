import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image } from 'react-native';
import { aiGuessesToItems } from '../core/diary';
import { useAllFoods } from '../data/selectors';
import { useSession } from '../data/session';
import { analyzeMealPhoto, prepareImage } from '../services/aiVision';
import { Button, Card, ErrorBox, H2, Loading, P, Row, Screen } from '../ui/kit';

export default function Foto() {
  const router = useRouter();
  const foods = useAllFoods();
  const [uri, setUri] = useState<string>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();

  const pick = async (camera: boolean) => {
    setError(undefined);
    try {
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return setError('Permissão de câmera negada.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (!r.canceled && r.assets[0]) setUri(r.assets[0].uri);
    } catch (e) {
      setError((e as Error).message || 'Não foi possível abrir a câmera.');
    }
  };

  const analyze = async () => {
    if (!uri) return;
    setError(undefined);
    try {
      setBusy('Preparando a foto…');
      const b64 = await prepareImage(uri);
      setBusy('Identificando alimentos…');
      const { items, notes } = await analyzeMealPhoto(b64);
      useSession.getState().setDraft({ source: 'ai', items: aiGuessesToItems(items, foods), notes, photoUri: uri });
      router.replace('/revisao');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Screen>
      <Card tone="primary">
        <H2>📷 Foto da refeição</H2>
        <P small>A IA identifica os alimentos e estima as gramas. Você revisa tudo antes de salvar. Dica: foto de cima, com boa luz e o prato inteiro.</P>
        <Row gap={8}>
          <Button title="Tirar foto" onPress={() => void pick(true)} style={{ flex: 1 }} disabled={!!busy} />
          <Button kind="soft" title="Galeria" onPress={() => void pick(false)} style={{ flex: 1 }} disabled={!!busy} />
        </Row>
      </Card>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: 260, borderRadius: 18 }} resizeMode="cover" /> : null}
      {busy ? <Loading label={busy} /> : null}
      <ErrorBox message={error} />
      {uri && !busy ? <Button title="Analisar com IA" onPress={() => void analyze()} /> : null}
      <P muted small>Precisa de internet. Sem conexão, use o registro manual ou o código de barras.</P>
    </Screen>
  );
}
