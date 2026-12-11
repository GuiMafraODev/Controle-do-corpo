import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SPECIES, type Mood, type Species } from '../../core/pet';
import { Button, C, Field, H2, P } from '../kit';
import { PetArt } from './PetArt';
import { PetAvatar } from './PetAvatar';

const PREVIEW_MOODS: Mood[] = ['happy', 'celebrating', 'hungry', 'thirsty', 'zen', 'sleepy', 'worried', 'neutral'];

export function PetPicker({
  initial,
  onDone,
  cta = 'Escolher',
}: {
  initial?: { species: Species; name: string } | null;
  onDone: (p: { species: Species; name: string }) => void;
  cta?: string;
}) {
  const [species, setSpecies] = useState<Species>(initial?.species ?? 'axolotl');
  const [name, setName] = useState(initial?.name ?? SPECIES.find((x) => x.id === (initial?.species ?? 'axolotl'))!.defaultName);
  const [moodIdx, setMoodIdx] = useState(0);
  const info = SPECIES.find((x) => x.id === species)!;
  const error = name.trim().length < 1 ? 'Dê um nome ao seu bichinho' : name.length > 16 ? 'Máximo de 16 letras' : undefined;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <PetAvatar
          species={species}
          mood={PREVIEW_MOODS[moodIdx]}
          size={170}
          speech={`Oi! Eu sou ${name || '…'}! ${info.sound}`}
          onPress={() => setMoodIdx((i) => (i + 1) % PREVIEW_MOODS.length)}
        />
        <P muted small>Toque no bichinho para ver as expressões</P>
      </View>
      <View style={st.grid}>
        {SPECIES.map((sp) => {
          const on = sp.id === species;
          return (
            <Pressable
              key={sp.id}
              onPress={() => {
                // troca o nome padrão junto, se o usuário ainda não personalizou
                if (SPECIES.some((x) => x.defaultName === name) || !name) setName(sp.defaultName);
                setSpecies(sp.id);
              }}
              style={[st.tile, on && st.tileOn]}
              accessibilityState={{ selected: on }}
            >
              <PetArt species={sp.id} mood="happy" size={64} />
              <Text style={[st.tileText, on && { color: C.primary }]}>{sp.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <H2>Nome</H2>
      <Field label="Como vai se chamar?" value={name} onChangeText={setName} error={error} maxLength={16} />
      <Button title={cta} disabled={!!error} onPress={() => onDone({ species, name: name.trim() })} />
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  tile: { width: 92, alignItems: 'center', paddingVertical: 8, borderRadius: 16, borderWidth: 2, borderColor: C.line, backgroundColor: '#fff' },
  tileOn: { borderColor: C.primary, backgroundColor: C.primarySoft },
  tileText: { fontSize: 13, fontWeight: '700', color: C.ink },
});
