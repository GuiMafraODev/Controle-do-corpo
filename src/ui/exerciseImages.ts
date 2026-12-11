/**
 * Fotos dos exercícios (posição 1 e posição 2), embutidas no app para funcionar offline.
 * Fonte: Free Exercise DB (github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
 * Exercício sem foto usa a ilustração vetorial de reserva (MovementArt).
 */
import type { ImageSourcePropType } from 'react-native';

export const EXERCISE_IMAGES: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {
  'agachamento-livre': [require('../../assets/exercises/agachamento-livre-0.jpg'), require('../../assets/exercises/agachamento-livre-1.jpg')],
  'leg-press': [require('../../assets/exercises/leg-press-0.jpg'), require('../../assets/exercises/leg-press-1.jpg')],
  'goblet': [require('../../assets/exercises/goblet-0.jpg'), require('../../assets/exercises/goblet-1.jpg')],
  'agachamento-livre-pc': [require('../../assets/exercises/agachamento-livre-pc-0.jpg'), require('../../assets/exercises/agachamento-livre-pc-1.jpg')],
  'terra-romeno': [require('../../assets/exercises/terra-romeno-0.jpg'), require('../../assets/exercises/terra-romeno-1.jpg')],
  'ponte-gluteo': [require('../../assets/exercises/ponte-gluteo-0.jpg'), require('../../assets/exercises/ponte-gluteo-1.jpg')],
  'mesa-flexora': [require('../../assets/exercises/mesa-flexora-0.jpg'), require('../../assets/exercises/mesa-flexora-1.jpg')],
  'supino-reto': [require('../../assets/exercises/supino-reto-0.jpg'), require('../../assets/exercises/supino-reto-1.jpg')],
  'supino-halter': [require('../../assets/exercises/supino-halter-0.jpg'), require('../../assets/exercises/supino-halter-1.jpg')],
  'flexao': [require('../../assets/exercises/flexao-0.jpg'), require('../../assets/exercises/flexao-1.jpg')],
  'desenvolvimento': [require('../../assets/exercises/desenvolvimento-0.jpg'), require('../../assets/exercises/desenvolvimento-1.jpg')],
  'flexao-declinada': [require('../../assets/exercises/flexao-declinada-0.jpg'), require('../../assets/exercises/flexao-declinada-1.jpg')],
  'puxada-frente': [require('../../assets/exercises/puxada-frente-0.jpg'), require('../../assets/exercises/puxada-frente-1.jpg')],
  'barra-fixa': [require('../../assets/exercises/barra-fixa-0.jpg'), require('../../assets/exercises/barra-fixa-1.jpg')],
  'remada-curvada': [require('../../assets/exercises/remada-curvada-0.jpg'), require('../../assets/exercises/remada-curvada-1.jpg')],
  'remada-toalha': [require('../../assets/exercises/remada-toalha-0.jpg'), require('../../assets/exercises/remada-toalha-1.jpg')],
  'afundo': [require('../../assets/exercises/afundo-0.jpg'), require('../../assets/exercises/afundo-1.jpg')],
  'bulgaro': [require('../../assets/exercises/bulgaro-0.jpg'), require('../../assets/exercises/bulgaro-1.jpg')],
  'prancha': [require('../../assets/exercises/prancha-0.jpg'), require('../../assets/exercises/prancha-1.jpg')],
  'abdominal-bicicleta': [require('../../assets/exercises/abdominal-bicicleta-0.jpg'), require('../../assets/exercises/abdominal-bicicleta-1.jpg')],
  'polichinelo': [require('../../assets/exercises/polichinelo-0.jpg'), require('../../assets/exercises/polichinelo-1.jpg')],
  'mountain-climber': [require('../../assets/exercises/mountain-climber-0.jpg'), require('../../assets/exercises/mountain-climber-1.jpg')],
};
