import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { extractProductCode, makeItem } from '../core/diary';
import { useSession } from '../data/session';
import { lookupBarcode } from '../services/openFoodFacts';
import { Button, C, Card, ErrorBox, Field, H2, Loading, P, Row, Screen } from '../ui/kit';

export default function Scanner() {
  const router = useRouter();
  const [perm, requestPerm] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [manual, setManual] = useState('');
  const lock = useRef(false);

  const handle = async (raw: string) => {
    if (lock.current) return;
    const code = extractProductCode(raw);
    if (!code) {
      setError('Este código não parece ser de um produto (EAN/UPC). Tente o código de barras da embalagem.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const p = await lookupBarcode(code);
      const grams = p.servingG ?? 100;
      useSession.getState().setDraft({
        source: 'barcode',
        items: [makeItem(p.brand ? `${p.name} (${p.brand})` : p.name, grams, p.per100, { barcode: code })],
      });
      router.replace('/revisao');
    } catch (e) {
      setError((e as Error).message);
      lock.current = false;
    } finally {
      setBusy(false);
    }
  };

  const onScan = (r: BarcodeScanningResult) => void handle(r.data);

  return (
    <Screen>
      {perm?.granted ? (
        <View style={{ height: 320, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr', 'code128'] }}
            onBarcodeScanned={busy ? undefined : onScan}
          />
          <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '38%', height: 90, borderWidth: 3, borderColor: '#fff', borderRadius: 14, opacity: 0.8 }} />
        </View>
      ) : (
        <Card tone="primary">
          <H2>Câmera</H2>
          <P small>Precisamos da câmera para ler o código de barras ou QR code do produto.</P>
          {perm && !perm.canAskAgain ? <P small style={{ color: C.red }}>Permissão negada. Libere a câmera nas configurações do aparelho.</P> : null}
          <Button title="Permitir câmera" onPress={() => void requestPerm()} />
        </Card>
      )}
      {Platform.OS === 'web' ? <P muted small>No navegador a leitura depende do suporte da câmera; se não funcionar, digite o código abaixo.</P> : null}
      {busy ? <Loading label="Buscando produto…" /> : null}
      <ErrorBox message={error} />
      <Card>
        <H2>Digitar código</H2>
        <Row gap={8}>
          <Field label="Código de barras" keyboardType="numeric" value={manual} onChangeText={setManual} placeholder="7891234567890" />
          <Button title="Buscar" disabled={manual.trim().length < 8 || busy} onPress={() => void handle(manual)} style={{ marginTop: 18 }} />
        </Row>
        <P muted small>Dados nutricionais do Open Food Facts (base colaborativa). Produtos já consultados ficam salvos para uso offline.</P>
      </Card>
    </Screen>
  );
}
