/** Ilustração esquemática do movimento: posição inicial → posição final (boneco vetorial) */
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import type { Pattern } from '../core/workouts';
import { C } from './kit';

type Pt = [number, number];
interface Pose {
  head: Pt; neck: Pt; hip: Pt;
  kneeL: Pt; footL: Pt; kneeR?: Pt; footR?: Pt;
  elbowL: Pt; handL: Pt; elbowR?: Pt; handR?: Pt;
}

const stand: Pose = { head: [50, 14], neck: [50, 24], hip: [50, 62], kneeL: [50, 88], footL: [50, 114], elbowL: [50, 42], handL: [50, 60] };

const POSES: Record<Pattern, [Pose, Pose, string?]> = {
  squat: [
    { ...stand, elbowL: [62, 36], handL: [74, 38] },
    { head: [44, 38], neck: [46, 48], hip: [30, 80], kneeL: [60, 82], footL: [52, 114], elbowL: [62, 54], handL: [76, 56] },
  ],
  hinge: [
    stand,
    { head: [82, 42], neck: [74, 46], hip: [44, 62], kneeL: [50, 88], footL: [48, 114], elbowL: [72, 64], handL: [70, 82] },
  ],
  push: [
    { head: [86, 78], neck: [78, 82], hip: [45, 97], kneeL: [28, 105], footL: [12, 112], elbowL: [78, 97], handL: [78, 112] },
    { head: [87, 96], neck: [78, 100], hip: [45, 106], kneeL: [28, 109], footL: [12, 112], elbowL: [68, 94], handL: [78, 112] },
  ],
  pull: [
    { head: [76, 34], neck: [70, 42], hip: [44, 64], kneeL: [52, 88], footL: [48, 114], elbowL: [72, 60], handL: [72, 78] },
    { head: [76, 34], neck: [70, 42], hip: [44, 64], kneeL: [52, 88], footL: [48, 114], elbowL: [52, 52], handL: [64, 62] },
  ],
  lunge: [
    stand,
    { head: [50, 30], neck: [50, 40], hip: [48, 76], kneeL: [70, 86], footL: [72, 114], kneeR: [34, 110], footR: [20, 114], elbowL: [50, 56], handL: [50, 72] },
  ],
  press: [
    { ...stand, elbowL: [64, 36], handL: [60, 22] },
    { ...stand, elbowL: [54, 6], handL: [52, -8] },
  ],
  core: [
    { head: [86, 92], neck: [78, 96], hip: [45, 104], kneeL: [28, 108], footL: [12, 112], elbowL: [78, 112], handL: [94, 112] },
    { head: [86, 92], neck: [78, 96], hip: [45, 104], kneeL: [28, 108], footL: [12, 112], elbowL: [78, 112], handL: [94, 112] },
    'segure',
  ],
  cardio: [
    { head: [50, 14], neck: [50, 24], hip: [50, 62], kneeL: [46, 88], footL: [45, 114], kneeR: [54, 88], footR: [55, 114], elbowL: [42, 42], handL: [40, 60], elbowR: [58, 42], handR: [60, 60] },
    { head: [50, 14], neck: [50, 24], hip: [50, 62], kneeL: [40, 88], footL: [30, 114], kneeR: [60, 88], footR: [70, 114], elbowL: [36, 12], handL: [28, 0], elbowR: [64, 12], handR: [72, 0] },
  ],
};

function Figure({ p, dx, color }: { p: Pose; dx: number; color: string }) {
  const L = (a: Pt, b: Pt, w = 5) => <Line x1={a[0] + dx} y1={a[1]} x2={b[0] + dx} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  return (
    <G>
      {L(p.neck, p.hip, 6)}
      {L(p.hip, p.kneeL)}
      {L(p.kneeL, p.footL)}
      {p.kneeR && p.footR ? (
        <G>
          {L(p.hip, p.kneeR)}
          {L(p.kneeR, p.footR)}
        </G>
      ) : null}
      {L(p.neck, p.elbowL)}
      {L(p.elbowL, p.handL)}
      {p.elbowR && p.handR ? (
        <G>
          {L(p.neck, p.elbowR)}
          {L(p.elbowR, p.handR)}
        </G>
      ) : null}
      <Circle cx={p.head[0] + dx} cy={p.head[1]} r={8} fill={color} />
    </G>
  );
}

export function MovementArt({ pattern, width = 300 }: { pattern: Pattern; width?: number }) {
  const [a, b, note] = POSES[pattern];
  return (
    <Svg width={width} height={(width * 140) / 230} viewBox="0 -14 230 140" accessibilityLabel="Ilustração do movimento">
      <Line x1={0} y1={116} x2={230} y2={116} stroke={C.line} strokeWidth={3} />
      <Figure p={a} dx={5} color={C.muted} />
      <Path d="M108 60 L124 60 M118 54 L124 60 L118 66" stroke={C.primary} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Figure p={b} dx={125} color={C.primary} />
      <SvgText x={55} y={-2} fontSize={10} fontFamily="sans-serif" fill={C.muted} textAnchor="middle">início</SvgText>
      <SvgText x={175} y={-2} fontSize={10} fontFamily="sans-serif" fill={C.primary} textAnchor="middle">{note ?? 'fim'}</SvgText>
    </Svg>
  );
}
