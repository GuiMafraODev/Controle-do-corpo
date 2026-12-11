import { useRouter } from 'expo-router';
import { useApp } from '../data/store';
import { H1, P, Screen } from '../ui/kit';
import { PetPicker } from '../ui/pets/PetPicker';

export default function Onboarding() {
  const router = useRouter();
  const patch = useApp((s) => s.patch);
  return (
    <Screen>
      <H1>Bem-vindo ao ControleDoCorpo!</H1>
      <P muted>Escolha um companheiro. Ele vai reagir às suas refeições, à água, ao jejum e comemorar suas conquistas com você.</P>
      <PetPicker
        cta="Continuar"
        onDone={(pet) => {
          patch({ pet, onboarded: true });
          // próximo passo: preencher corpo e metas
          router.replace('/corpo');
        }}
      />
    </Screen>
  );
}
