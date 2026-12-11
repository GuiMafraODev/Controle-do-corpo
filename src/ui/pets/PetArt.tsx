/**
 * Mascotes originais em estilo cartoon (SVG vetorial, leve e nítido em qualquer tela).
 * Cada espécie desenha o corpo; o rosto e os acessórios mudam conforme o humor.
 */
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import type { Mood, Species } from '../../core/pet';

const OUT = '#3B2E4A';
const SW = 3;

interface FaceProps {
  lx: number;
  rx: number;
  ey: number;
  my: number;
  mood: Mood;
  s?: number;
  cheeks?: boolean;
}

function Eyes({ lx, rx, ey, mood, s = 1 }: FaceProps) {
  const r = 7 * s;
  const eye = (x: number) => {
    switch (mood) {
      case 'celebrating':
        return <Path key={x} d={`M${x - r} ${ey + 2} Q${x} ${ey - r - 3} ${x + r} ${ey + 2}`} stroke={OUT} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
      case 'zen':
        return <Path key={x} d={`M${x - r} ${ey - 1} Q${x} ${ey + r} ${x + r} ${ey - 1}`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />;
      case 'sleepy':
        return <Path key={x} d={`M${x - r} ${ey + 1} L${x + r} ${ey + 1}`} stroke={OUT} strokeWidth={3} strokeLinecap="round" />;
      case 'thirsty':
        // olhos cansados: ovais achatados com brilho
        return (
          <G key={x}>
            <Ellipse cx={x} cy={ey + 1} rx={r} ry={r * 0.55} fill={OUT} />
            <Circle cx={x + 2 * s} cy={ey} r={1.8 * s} fill="#fff" />
          </G>
        );
      default: {
        const big = mood === 'hungry' ? 1.2 : mood === 'neutral' ? 0.9 : 1;
        return (
          <G key={x}>
            <Circle cx={x} cy={ey} r={r * big} fill={OUT} />
            <Circle cx={x + 2.2 * s} cy={ey - 2.4 * s} r={2.6 * s * big} fill="#fff" />
            {mood === 'hungry' ? <Circle cx={x - 2 * s} cy={ey + 2.5 * s} r={1.3 * s} fill="#fff" /> : null}
          </G>
        );
      }
    }
  };
  return (
    <G>
      {eye(lx)}
      {eye(rx)}
      {mood === 'worried' ? (
        <G>
          <Path d={`M${lx - 9} ${ey - 13} L${lx + 6} ${ey - 17}`} stroke={OUT} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${rx + 9} ${ey - 13} L${rx - 6} ${ey - 17}`} stroke={OUT} strokeWidth={3} strokeLinecap="round" />
        </G>
      ) : null}
    </G>
  );
}

function Mouth({ lx, rx, my, mood }: FaceProps) {
  const cx = (lx + rx) / 2;
  switch (mood) {
    case 'celebrating':
      return (
        <G>
          <Path d={`M${cx - 12} ${my - 3} Q${cx} ${my + 18} ${cx + 12} ${my - 3} Z`} fill="#7A2E3A" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
          <Ellipse cx={cx} cy={my + 7} rx={5.5} ry={3.5} fill="#F27C96" />
        </G>
      );
    case 'happy':
      return <Path d={`M${cx - 10} ${my} Q${cx} ${my + 11} ${cx + 10} ${my}`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case 'neutral':
    case 'zen':
      return <Path d={`M${cx - 6} ${my + 1} Q${cx} ${my + 6} ${cx + 6} ${my + 1}`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case 'hungry':
      return (
        <G>
          <Ellipse cx={cx} cy={my + 3} rx={6} ry={7} fill="#7A2E3A" stroke={OUT} strokeWidth={2.5} />
          <Path d={`M${cx + 7} ${my + 5} q 3 6 0 9 q -3 -3 0 -9`} fill="#7CC8F2" />
        </G>
      );
    case 'thirsty':
      return (
        <G>
          <Path d={`M${cx - 8} ${my} L${cx + 8} ${my}`} stroke={OUT} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${cx - 4} ${my} Q${cx} ${my + 13} ${cx + 4} ${my}`} fill="#F27C96" stroke={OUT} strokeWidth={2} />
        </G>
      );
    case 'sleepy':
      return <Ellipse cx={cx} cy={my + 3} rx={4} ry={5} fill="#7A2E3A" stroke={OUT} strokeWidth={2} />;
    case 'worried':
      return <Path d={`M${cx - 10} ${my + 4} q 5 -6 10 0 q 5 6 10 0`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />;
  }
}

function Face(p: FaceProps) {
  const showCheeks = p.cheeks !== false && ['celebrating', 'happy', 'neutral', 'zen'].includes(p.mood);
  return (
    <G>
      {showCheeks ? (
        <G>
          <Ellipse cx={p.lx - 8} cy={p.ey + 13} rx={8} ry={5} fill="#FF8FAB" opacity={0.55} />
          <Ellipse cx={p.rx + 8} cy={p.ey + 13} rx={8} ry={5} fill="#FF8FAB" opacity={0.55} />
        </G>
      ) : null}
      <Eyes {...p} />
      <Mouth {...p} />
    </G>
  );
}

/** Acessórios por humor, posicionados em relação ao topo da cabeça */
function Extras({ mood, top, right }: { mood: Mood; top: number; right: number }) {
  switch (mood) {
    case 'celebrating':
      return (
        <G>
          <Polygon points={`88,${top + 6} 112,${top + 6} 100,${top - 30}`} fill="#FFCE3A" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
          <Path d={`M93 ${top - 8} L107 ${top - 8} M96 ${top - 18} L104 ${top - 18}`} stroke="#F2577A" strokeWidth={3} />
          <Circle cx={100} cy={top - 32} r={5} fill="#F2577A" stroke={OUT} strokeWidth={2} />
          <Rect x={30} y={30} width={7} height={7} fill="#4BA3C7" transform="rotate(25 33 33)" />
          <Rect x={164} y={46} width={7} height={7} fill="#F0A928" transform="rotate(-20 167 49)" />
          <Circle cx={170} cy={22} r={4} fill="#F2577A" />
          <Circle cx={22} cy={70} r={4} fill="#2FA36B" />
          <Rect x={150} y={8} width={6} height={10} fill="#6C4BD8" transform="rotate(30 153 13)" />
          <Rect x={44} y={10} width={6} height={10} fill="#F08A24" transform="rotate(-30 47 15)" />
        </G>
      );
    case 'sleepy':
      return (
        <G>
          <SvgText x={right - 6} y={top + 10} fontSize={20} fontWeight="bold" fill="#6C4BD8">Z</SvgText>
          <SvgText x={right + 10} y={top - 6} fontSize={15} fontWeight="bold" fill="#8F78E6">z</SvgText>
          <SvgText x={right + 22} y={top - 18} fontSize={11} fontWeight="bold" fill="#B3A3F0">z</SvgText>
        </G>
      );
    case 'thirsty':
    case 'worried':
      return <Path d={`M${right - 4} ${top + 24} q 7 11 0 16 q -7 -5 0 -16`} fill="#8FD3FF" stroke={OUT} strokeWidth={2} />;
    case 'hungry':
      return (
        <G>
          <Circle cx={right - 4} cy={top + 14} r={3} fill="#fff" stroke={OUT} strokeWidth={1.5} />
          <Circle cx={right + 4} cy={top + 2} r={5} fill="#fff" stroke={OUT} strokeWidth={1.5} />
          <Ellipse cx={right + 22} cy={top - 18} rx={20} ry={16} fill="#fff" stroke={OUT} strokeWidth={2} />
          <Circle cx={right + 22} cy={top - 17} r={8} fill="#E5484D" />
          <Path d={`M${right + 22} ${top - 25} q 2 -5 6 -6`} stroke="#3F8F3A" strokeWidth={2.5} fill="none" />
        </G>
      );
    case 'zen':
      return <Ellipse cx={100} cy={top - 8} rx={26} ry={6} fill="none" stroke="#F4C430" strokeWidth={3.5} />;
    default:
      return null;
  }
}

/* ------------------------- Espécies ------------------------- */

type Body = (mood: Mood) => { el: React.ReactNode; top: number; right: number };

const axolotl: Body = (mood) => {
  const main = '#F9B4CF', dark = '#E86FA0', belly = '#FFD9E8';
  const gills = [
    [42, 70, -35], [34, 93, 0], [42, 116, 35],
    [158, 70, 35], [166, 93, 0], [158, 116, -35],
  ];
  return {
    top: 49,
    right: 150,
    el: (
      <G>
        <Path d="M136 162 Q190 158 186 118 Q172 148 132 146 Z" fill={dark} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Ellipse cx={100} cy={158} rx={44} ry={26} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={163} rx={26} ry={15} fill={belly} />
        <Ellipse cx={72} cy={180} rx={11} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={128} cy={180} rx={11} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        {gills.map(([x, y, r]) => (
          <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx={18} ry={7.5} fill={dark} stroke={OUT} strokeWidth={SW} transform={`rotate(${r} ${x} ${y})`} />
        ))}
        <Ellipse cx={100} cy={95} rx={60} ry={46} fill={main} stroke={OUT} strokeWidth={SW} />
        <Face lx={78} rx={122} ey={92} my={110} mood={mood} />
      </G>
    ),
  };
};

const snake: Body = (mood) => {
  const main = '#7CC47F', dark = '#4E9A55', belly = '#DDF2BF';
  return {
    top: 52,
    right: 146,
    el: (
      <G>
        <Ellipse cx={100} cy={170} rx={68} ry={18} fill={dark} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={152} rx={54} ry={16} fill={main} stroke={OUT} strokeWidth={SW} />
        <Circle cx={66} cy={170} r={4} fill={main} />
        <Circle cx={134} cy={168} r={4} fill={main} />
        <Circle cx={84} cy={150} r={3.5} fill={dark} />
        <Circle cx={118} cy={152} r={3.5} fill={dark} />
        <Path d="M80 154 Q76 124 90 112 L112 112 Q126 124 120 154 Z" fill={main} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M92 152 Q90 130 98 118 L104 118 Q112 130 108 152 Z" fill={belly} />
        <Ellipse cx={100} cy={88} rx={47} ry={36} fill={main} stroke={OUT} strokeWidth={SW} />
        <Circle cx={80} cy={62} r={4.5} fill={dark} />
        <Circle cx={120} cy={63} r={4.5} fill={dark} />
        <Circle cx={100} cy={57} r={4} fill={dark} />
        {mood === 'happy' || mood === 'celebrating' ? (
          <Path d="M100 116 L100 132 M100 132 L94 139 M100 132 L106 139" stroke="#E5484D" strokeWidth={3} strokeLinecap="round" fill="none" />
        ) : null}
        <Face lx={82} rx={118} ey={84} my={104} mood={mood} />
      </G>
    ),
  };
};

const dog: Body = (mood) => {
  const main = '#E0A96D', dark = '#9A6435', snout = '#F7E0C4';
  return {
    top: 42,
    right: 150,
    el: (
      <G>
        <Path d="M138 154 Q172 138 164 108" stroke={OUT} strokeWidth={13} strokeLinecap="round" fill="none" />
        <Path d="M138 154 Q172 138 164 108" stroke={dark} strokeWidth={8} strokeLinecap="round" fill="none" />
        <Ellipse cx={100} cy={160} rx={46} ry={28} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={166} rx={24} ry={15} fill={snout} />
        <Ellipse cx={77} cy={184} rx={14} ry={8} fill={snout} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={123} cy={184} rx={14} ry={8} fill={snout} stroke={OUT} strokeWidth={SW} />
        <Circle cx={100} cy={92} r={50} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={122} cy={82} rx={15} ry={13} fill={dark} opacity={0.45} />
        <Ellipse cx={53} cy={96} rx={16} ry={33} fill={dark} stroke={OUT} strokeWidth={SW} transform="rotate(18 53 96)" />
        <Ellipse cx={147} cy={96} rx={16} ry={33} fill={dark} stroke={OUT} strokeWidth={SW} transform="rotate(-18 147 96)" />
        <Ellipse cx={100} cy={117} rx={25} ry={18} fill={snout} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={107} rx={8.5} ry={6} fill={OUT} />
        <Circle cx={97} cy={105} r={2} fill="#fff" />
        <Face lx={80} rx={120} ey={86} my={121} mood={mood} />
      </G>
    ),
  };
};

const pogona: Body = (mood) => {
  const main = '#E9BC6C', dark = '#B9833A', belly = '#F7E2AE';
  return {
    top: 52,
    right: 150,
    el: (
      <G>
        <Path d="M140 168 Q186 172 192 138 Q176 160 138 156 Z" fill={main} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M64 146 L70 136 L76 146 L84 134 L92 146 L100 133 L108 146 L116 134 L124 146 L130 136 L136 146" fill={dark} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
        <Ellipse cx={100} cy={162} rx={48} ry={24} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={168} rx={28} ry={12} fill={belly} />
        <Ellipse cx={70} cy={182} rx={13} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={130} cy={182} rx={13} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        <Path d="M54 112 L60 134 L68 120 L76 140 L84 124 L92 142 L100 126 L108 142 L116 124 L124 140 L132 120 L140 134 L146 112 Z" fill={dark} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M50 100 Q52 54 100 52 Q148 54 150 100 Q150 128 100 132 Q50 128 50 100 Z" fill={main} stroke={OUT} strokeWidth={SW} />
        <Path d="M50 88 L38 80 L50 76 M150 88 L162 80 L150 76" fill={dark} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Circle cx={88} cy={64} r={3} fill={dark} />
        <Circle cx={112} cy={64} r={3} fill={dark} />
        <Circle cx={100} cy={60} r={3} fill={dark} />
        <Face lx={78} rx={122} ey={88} my={110} mood={mood} />
      </G>
    ),
  };
};

const cat: Body = (mood) => {
  const main = '#BDBAD0', dark = '#8C88A6', inner = '#F7B6C8';
  return {
    top: 30,
    right: 148,
    el: (
      <G>
        <Path d="M136 166 Q176 160 168 128 Q164 116 172 108" stroke={OUT} strokeWidth={13} strokeLinecap="round" fill="none" />
        <Path d="M136 166 Q176 160 168 128 Q164 116 172 108" stroke={main} strokeWidth={8} strokeLinecap="round" fill="none" />
        <Ellipse cx={100} cy={160} rx={42} ry={28} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={80} cy={184} rx={12} ry={7} fill="#fff" stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={120} cy={184} rx={12} ry={7} fill="#fff" stroke={OUT} strokeWidth={SW} />
        <Path d="M56 74 L64 28 L94 56 Z" fill={main} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M144 74 L136 28 L106 56 Z" fill={main} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M64 64 L68 40 L84 56 Z" fill={inner} />
        <Path d="M136 64 L132 40 L116 56 Z" fill={inner} />
        <Ellipse cx={100} cy={94} rx={54} ry={45} fill={main} stroke={OUT} strokeWidth={SW} />
        <Path d="M92 52 L94 64 M100 50 L100 63 M108 52 L106 64" stroke={dark} strokeWidth={3.5} strokeLinecap="round" />
        <Path d="M95 102 L105 102 L100 108 Z" fill={inner} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
        <Path d="M60 104 L80 106 M60 114 L80 111 M140 104 L120 106 M140 114 L120 111" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
        <Face lx={80} rx={120} ey={88} my={110} mood={mood} />
      </G>
    ),
  };
};

const capybara: Body = (mood) => {
  const main = '#B5825A', dark = '#7E5634', snout = '#93653F';
  return {
    top: 48,
    right: 152,
    el: (
      <G>
        <Ellipse cx={100} cy={160} rx={54} ry={28} fill={main} stroke={OUT} strokeWidth={SW} />
        <Rect x={68} y={176} width={18} height={14} rx={6} fill={dark} stroke={OUT} strokeWidth={SW} />
        <Rect x={114} y={176} width={18} height={14} rx={6} fill={dark} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={60} cy={54} rx={11} ry={9} fill={dark} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={140} cy={54} rx={11} ry={9} fill={dark} stroke={OUT} strokeWidth={SW} />
        <Rect x={46} y={48} width={108} height={88} rx={40} fill={main} stroke={OUT} strokeWidth={SW} />
        <Rect x={64} y={98} width={72} height={36} rx={18} fill={snout} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={89} cy={108} rx={4} ry={3} fill={OUT} />
        <Ellipse cx={111} cy={108} rx={4} ry={3} fill={OUT} />
        {mood !== 'celebrating' && mood !== 'zen' ? (
          <G>
            <Circle cx={100} cy={36} r={13} fill="#F5A623" stroke={OUT} strokeWidth={SW} />
            <Path d="M100 23 Q108 14 116 18 Q108 26 100 23 Z" fill="#5BAA4A" stroke={OUT} strokeWidth={2} />
          </G>
        ) : null}
        <Face lx={76} rx={124} ey={80} my={124} mood={mood} s={0.85} />
      </G>
    ),
  };
};

const turtle: Body = (mood) => {
  const skin = '#93CF7E', shell = '#5E8C4A', light = '#86B66A', rim = '#EBDDAA';
  return {
    top: 32,
    right: 140,
    el: (
      <G>
        <Ellipse cx={56} cy={176} rx={15} ry={10} fill={skin} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={144} cy={176} rx={15} ry={10} fill={skin} stroke={OUT} strokeWidth={SW} />
        <Path d="M170 150 L186 156 L170 162 Z" fill={skin} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M28 164 Q28 98 100 94 Q172 98 172 164 Z" fill={shell} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Polygon points="100,112 120,124 120,146 100,158 80,146 80,124" fill={light} stroke={OUT} strokeWidth={2} />
        <Path d="M80 124 L52 118 M120 124 L148 118 M80 146 L50 156 M120 146 L150 156 M100 112 L100 96" stroke={OUT} strokeWidth={2} />
        <Rect x={24} y={156} width={152} height={14} rx={7} fill={rim} stroke={OUT} strokeWidth={SW} />
        <Rect x={86} y={92} width={28} height={18} fill={skin} />
        <Circle cx={100} cy={70} r={40} fill={skin} stroke={OUT} strokeWidth={SW} />
        <Face lx={84} rx={116} ey={66} my={86} mood={mood} s={0.9} />
      </G>
    ),
  };
};

const bunny: Body = (mood) => {
  const main = '#F6F0E7', dark = '#CFC3B4', inner = '#F7B6C8';
  return {
    top: 6,
    right: 148,
    el: (
      <G>
        <Circle cx={142} cy={168} r={11} fill="#fff" stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={162} rx={42} ry={26} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={78} cy={184} rx={14} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={122} cy={184} rx={14} ry={7} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={78} cy={44} rx={14} ry={38} fill={main} stroke={OUT} strokeWidth={SW} transform="rotate(-10 78 44)" />
        <Ellipse cx={122} cy={44} rx={14} ry={38} fill={main} stroke={OUT} strokeWidth={SW} transform={mood === 'sleepy' || mood === 'worried' ? 'rotate(55 122 70)' : 'rotate(10 122 44)'} />
        <Ellipse cx={78} cy={46} rx={6.5} ry={27} fill={inner} transform="rotate(-10 78 46)" />
        <Ellipse cx={122} cy={46} rx={6.5} ry={27} fill={inner} transform={mood === 'sleepy' || mood === 'worried' ? 'rotate(55 122 72)' : 'rotate(10 122 46)'} />
        <Circle cx={100} cy={100} r={48} fill={main} stroke={OUT} strokeWidth={SW} />
        <Ellipse cx={100} cy={124} rx={20} ry={12} fill={dark} opacity={0.35} />
        <Path d="M95 108 L105 108 L100 113 Z" fill={inner} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
        {mood !== 'celebrating' && mood !== 'hungry' && mood !== 'sleepy' ? (
          <Rect x={95} y={119} width={10} height={9} rx={2} fill="#fff" stroke={OUT} strokeWidth={2} />
        ) : null}
        <Face lx={82} rx={118} ey={96} my={115} mood={mood} />
      </G>
    ),
  };
};

const BODIES: Record<Species, Body> = { axolotl, snake, dog, pogona, cat, capybara, turtle, bunny };

export function PetArt({ species, mood, size = 180 }: { species: Species; mood: Mood; size?: number }) {
  const { el, top, right } = BODIES[species](mood);
  return (
    // viewBox com margem para chapéu, balão e "Zzz" não cortarem
    <Svg width={size} height={(size * 245) / 220} viewBox="-10 -45 220 245" accessibilityLabel={`Mascote ${species}`}>
      <Ellipse cx={100} cy={192} rx={62} ry={7} fill="#000" opacity={0.08} />
      {el}
      <Extras mood={mood} top={top} right={right} />
    </Svg>
  );
}
