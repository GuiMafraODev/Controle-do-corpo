import { useRouter } from 'expo-router';
import { useApp } from '../data/store';
import { Screen } from '../ui/kit';
import { PetPicker } from '../ui/pets/PetPicker';

export default function ChangePet() {
  const router = useRouter();
  const pet = useApp((s) => s.pet);
  const patch = useApp((s) => s.patch);
  return (
    <Screen>
      <PetPicker
        initial={pet}
        cta="Salvar"
        onDone={(p) => {
          patch({ pet: p });
          router.back();
        }}
      />
    </Screen>
  );
}
