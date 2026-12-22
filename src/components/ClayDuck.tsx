import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { DUCK_BODY_IDS, type DuckBodyId } from "../../shared/duck-bodies";
import type { MarkGaze } from "./mascot-engine";

/** The soft motions a clay duck plays when poked or answering an app moment. */
export type ClayDuckMotion = "hop" | "spin" | "wiggle" | "nod" | "squish" | "pulse";

export interface ClayDuckHandle {
  blink: () => void;
  spin: (durationMs?: number) => void;
  poke: () => void;
  play: (motion: ClayDuckMotion) => void;
}

/** Pixel states that change how the clay duck's face reads. */
type FaceMood = "rest" | "happy" | "sleepy" | "wide" | "sad" | "focus" | "waking" | "puzzled";

function moodOf(state: string | undefined): FaceMood {
  switch (state) {
    case "happy": case "done": case "excited": case "love": return "happy";
    case "sleeping": return "sleepy";
    case "waking": return "waking";
    case "surprised": return "wide";
    case "sad": case "error": return "sad";
    case "thinking": case "searching": case "working": return "focus";
    case "confused": return "puzzled";
    default: return "rest";
  }
}

interface FaceSpec { x: number; y: number; gap: number; scale?: number }
interface ShineSpec { cx: number; cy: number; rx: number; ry: number; rot?: number }

interface Variant {
  /** the clay body shapes, filled with the bot's colour (or the shared sheen overlay) */
  body: (fill: string) => ReactNode;
  /** shapes in front of the body, also filled with the bot's colour / sheen */
  front?: (fill: string) => ReactNode;
  /** props under the duck: puddle, nest, lily pad, splash */
  ground?: (ids: { bill: string; water: string; wood: string; leaf: string }) => ReactNode;
  /** duck-coloured details that sit on top of the body: head tufts, neck band, fluffy puffs */
  decor?: (ids: { bill: string; water: string; wood: string; leaf: string }) => ReactNode;
  /** shared-coloured details: bill, feet, flowers, water drops */
  extras: (ids: { bill: string; water: string; wood: string; leaf: string }) => ReactNode;
  face: FaceSpec;
  /** gloss on the head, clipped to the body silhouette so it never shows outside the duck */
  shine: ShineSpec;
  /** no cheeks for the rubber ducky's sleek look */
  cheeks?: boolean;
}

const BODY_SHAPES = (fill: string, children: ReactNode) => <g style={{ fill }}>{children}</g>;

/** The shared bright-orange bill, drawn from the point where it meets the head. */
function Bill({ x, y, scale = 1, bill }: { x: number; y: number; scale?: number; bill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0-4.2c4.8-2 10.2-1.8 12.4.4 1.8 1.8 1.2 4.8-1.4 6.4-2.8 1.6-6.8 2-10.9 1.2-.6-2.6-.6-5.4-.1-8z" fill={`url(#${bill})`} />
      <path d="M.4 3.4c3.4.9 6.9.8 9.6-.2-1 2.4-4.4 3.6-9.3 2.4z" fill="#ea580c" opacity=".78" />
      <circle cx="7.2" cy="-1.5" r=".85" fill="#9a3412" opacity=".45" />
      <path d="M1.8-3.1c2.6-1 5.8-1.2 8.2-.5" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

/** The two little webbed feet under a standing duck. */
function Feet({ bill, y = 52.8, left = 26.5, right = 36.5, rx = 5, ry = 2 }: { bill: string; y?: number; left?: number; right?: number; rx?: number; ry?: number }) {
  return (
    <g fill={`url(#${bill})`}>
      <ellipse cx={left} cy={y} rx={rx} ry={ry} />
      <ellipse cx={right} cy={y} rx={rx} ry={ry} />
      <path d={`M${left - 2.4} ${y - 0.4}h4.8M${right - 2.4} ${y - 0.4}h4.8`} stroke="#9a3412" strokeOpacity=".35" strokeWidth=".7" strokeLinecap="round" />
    </g>
  );
}

const VARIANTS: Record<DuckBodyId, Variant> = {
  quack: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M14.5 33.5c-4.4-1.2-7.6-4-8-8.2 3.4.8 6.6 2.8 9.2 6z" />
      <ellipse cx="31" cy="38.5" rx="18.5" ry="14" />
      <circle cx="36" cy="22.5" r="11.8" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.5" cy="40.5" rx="9" ry="6.2" transform="rotate(-18 24.5 40.5)" />),
    extras: ({ bill }) => <>
      <Feet bill={bill} />
      <Bill x={45.6} y={22.8} bill={bill} />
    </>,
    face: { x: 34.5, y: 21.2, gap: 8.2 },
    shine: { cx: 31.5, cy: 17.8, rx: 4.4, ry: 2.8, rot: -28 },
  },
  puddle: {
    ground: ({ water }) => <>
      <ellipse cx="32" cy="47.5" rx="25" ry="6.8" fill={`url(#${water})`} />
      <ellipse cx="32" cy="48" rx="18" ry="3.4" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" />
      <circle cx="11.5" cy="45.2" r="1.3" fill="#fff" fillOpacity=".45" />
      <circle cx="53" cy="46.2" r="1.1" fill="#fff" fillOpacity=".4" />
    </>,
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M17 34c-3.8-.8-6.8-3.2-7.4-7 3 .6 5.8 2.4 8 5.2z" />
      <ellipse cx="32" cy="34.5" rx="17" ry="13.8" />
      <circle cx="35" cy="21" r="11.2" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="25.2" cy="36.2" rx="8.2" ry="5.6" transform="rotate(-16 25.2 36.2)" />),
    extras: ({ bill }) => <>
      <Feet bill={bill} y={46.6} left={27} right={37} rx={4.4} ry={1.8} />
      <Bill x={44.4} y={21.4} scale={0.94} bill={bill} />
    </>,
    face: { x: 33.5, y: 19.8, gap: 7.8 },
    shine: { cx: 30.8, cy: 15.8, rx: 4, ry: 2.6, rot: -28 },
  },
  duckling: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M17 39c-3.4-.8-5.8-2.8-6.4-5.8 2.6.4 5 2 6.8 4.4z" />
      <ellipse cx="31.5" cy="40" rx="15.5" ry="12.6" />
      <circle cx="35" cy="24.5" r="11.6" />
      <path d="M33.2 14.2c0-3.2 2.4-5.6 4.9-5-1.9 1.4-2.3 3.2-1.7 5.1z" />
      <path d="M31 14.9c-1.6-2.4-4.4-3.2-6.2-1.8 1.8.8 3 2.2 3.6 4z" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.5" cy="41" rx="7.6" ry="5.4" transform="rotate(-16 24.5 41)" />),
    extras: ({ bill }) => <>
      <Feet bill={bill} y={52.6} left={26.5} right={36.5} rx={4.3} ry={1.8} />
      <Bill x={43.8} y={25.4} scale={0.82} bill={bill} />
    </>,
    face: { x: 34, y: 23.8, gap: 8.2, scale: 0.95 },
    shine: { cx: 30.8, cy: 19.4, rx: 4.2, ry: 2.7, rot: -28 },
  },
  mallard: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M14 34c-4.6-1.4-7.6-4.4-7.8-8.6 3.4 1 6.4 3 8.8 6.2z" />
      <ellipse cx="31" cy="38.8" rx="18" ry="14" />
      <circle cx="36.5" cy="22.5" r="11.4" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="24.5" cy="41" rx="8.8" ry="6" transform="rotate(-18 24.5 41)" />
      <path d="M24 22.6c4 3.2 11.6 4.2 17.6 1.8-.6 3.6-4.8 5.8-11.6 5.4-4.2-.2-6.8-2-8.2-4z" opacity=".22" />
    </>),
    decor: () => <>
      <path d="M26 32.6c4.4 3.4 14 4 20.6 1l.4 3.6c-7.2 3.2-16.6 2.6-21.8-.8z" fill="#f8fafc" opacity=".95" />
    </>,
    extras: ({ bill }) => <>
      <Feet bill={bill} y={53} />
      <Bill x={46.2} y={22.6} bill={bill} />
    </>,
    face: { x: 34.8, y: 21, gap: 8 },
    shine: { cx: 32, cy: 17.6, rx: 4.2, ry: 2.7, rot: -28 },
  },
  splash: {
    ground: ({ water }) => <>
      <path d="M5 47c4-4.4 8.4-2.6 11.4-5.6 3.4 3.6 7 2.6 10 5.4 3.4-4 8.6-3.8 11.6-6.6 3 3 6.6 2.8 9.6 5.6 2.6-2.6 5.4-3.6 9-4.6v10.4H5z" fill={`url(#${water})`} opacity=".92" />
      <ellipse cx="32" cy="49.4" rx="20" ry="3" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.1" />
    </>,
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M16.5 33c-3.6-.8-6.2-3-6.8-6.2 2.8.4 5.2 2 7.2 4.6z" />
      <ellipse cx="32" cy="36.5" rx="16.5" ry="13.5" />
      <circle cx="35" cy="22.5" r="10.8" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="25" cy="37.5" rx="7.8" ry="5.5" transform="rotate(-16 25 37.5)" />),
    extras: ({ bill, water }) => <>
      <path d="M17 13.2c-.4-4 2.6-6.8 5.6-6.2 1 3.4-1.2 6.6-5.6 6.2z" fill={`url(#${water})`} />
      <path d="M46 9.6c.2-3.4 3.2-5.4 5.8-4.4.4 3-1.8 5.2-5.8 4.4z" fill={`url(#${water})`} />
      <circle cx="34.5" cy="6.4" r="1.7" fill={`url(#${water})`} />
      <Feet bill={bill} y={47.4} left={26.5} right={36.5} rx={4.2} ry={1.7} />
      <Bill x={43.8} y={23.2} scale={0.88} bill={bill} />
    </>,
    face: { x: 33.8, y: 21.2, gap: 7.8 },
    shine: { cx: 30.8, cy: 17, rx: 4, ry: 2.6, rot: -28 },
  },
  nest: {
    ground: ({ wood }) => <>
      <ellipse cx="32" cy="45.6" rx="24" ry="8.4" fill={`url(#${wood})`} />
      <ellipse cx="32" cy="44" rx="18" ry="5.6" fill="#3f2411" opacity=".28" />
      <path d="M10 46c7 3.4 37 3.4 44 0M13 49.4c5.4 2.4 32.6 2.4 38 0" fill="none" stroke="#6b3f1d" strokeOpacity=".5" strokeWidth="1.2" strokeLinecap="round" />
    </>,
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M17.5 31.5c-3.4-.6-6-2.6-6.6-5.6 2.6.4 5 2 6.8 4.2z" />
      <ellipse cx="32" cy="33.5" rx="15.5" ry="13.2" />
      <circle cx="34.5" cy="21.5" r="10.8" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.8" cy="35.5" rx="7.4" ry="5.2" transform="rotate(-16 24.8 35.5)" />),
    extras: ({ bill }) => <>
      <Bill x={43.4} y={22.2} scale={0.9} bill={bill} />
      <path d="M16.5 41.6c3 1.2 7.4 1.6 12.4 1.1M38 42.8c3-.2 6-1 8.4-2.2" fill="none" stroke="#6b3f1d" strokeOpacity=".4" strokeWidth="1" strokeLinecap="round" />
    </>,
    face: { x: 33.4, y: 20, gap: 7.6 },
    shine: { cx: 30.6, cy: 16.2, rx: 4, ry: 2.6, rot: -28 },
  },
  rubber: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M12.8 35.5c-3.8-1.2-6.2-3.8-6.4-7.2 2.8.8 5.2 2.6 7.2 5.2z" />
      <ellipse cx="29.5" cy="38" rx="18.5" ry="13" />
      <circle cx="38" cy="22.5" r="11.5" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="23.8" cy="40.2" rx="8" ry="5.6" transform="rotate(-12 23.8 40.2)" />),
    extras: ({ bill }) => <Bill x={48} y={22.8} bill={bill} />,
    face: { x: 37, y: 20.8, gap: 8.2 },
    shine: { cx: 33.8, cy: 17.4, rx: 4.4, ry: 2.8, rot: -28 },
    cheeks: false,
  },
  plop: {
    body: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="31" cy="39" rx="18" ry="14" />
      <circle cx="34.5" cy="23" r="11.4" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="16.5" cy="39.4" rx="4.6" ry="7" transform="rotate(14 16.5 39.4)" />
      <ellipse cx="45" cy="40" rx="4.4" ry="6.4" transform="rotate(-14 45 40)" />
    </>),
    extras: ({ bill }) => <>
      <Feet bill={bill} y={53.2} left={27} right={37} rx={4.4} ry={1.9} />
      <Bill x={44.4} y={23.2} scale={0.92} bill={bill} />
    </>,
    face: { x: 33.4, y: 21.2, gap: 8.2 },
    shine: { cx: 30.8, cy: 17.6, rx: 4, ry: 2.6, rot: -28 },
  },
  pond: {
    ground: ({ leaf }) => <>
      <ellipse cx="32" cy="47.5" rx="25" ry="6.8" fill={`url(#${leaf})`} />
      <path d="M40 45.6l8.6 2.4-8.2 2.2z" fill="#16a34a" opacity=".7" />
      <ellipse cx="32" cy="48.2" rx="17" ry="3" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
      <g>
        <ellipse cx="14.5" cy="44.4" rx="3.2" ry="1.8" fill="#fbcfe8" transform="rotate(-28 14.5 44.4)" />
        <ellipse cx="14.5" cy="44.4" rx="3.2" ry="1.8" fill="#fbcfe8" transform="rotate(32 14.5 44.4)" />
        <ellipse cx="14.5" cy="44.4" rx="3.2" ry="1.8" fill="#fbcfe8" transform="rotate(92 14.5 44.4)" />
        <circle cx="14.5" cy="44.4" r="1.3" fill="#fde68a" />
      </g>
    </>,
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M18 31.5c-3.2-.6-5.6-2.4-6.2-5.2 2.4.4 4.6 1.8 6.4 4z" />
      <ellipse cx="32" cy="33.5" rx="15" ry="12.6" />
      <circle cx="35" cy="20.8" r="10.2" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.6" cy="34.5" rx="7.2" ry="5.2" transform="rotate(-16 24.6 34.5)" />),
    extras: ({ bill }) => <>
      <Feet bill={bill} y={45.2} left={27} right={36.5} rx={4} ry={1.6} />
      <Bill x={42.6} y={21.6} scale={0.86} bill={bill} />
    </>,
    face: { x: 33.4, y: 19.6, gap: 7.4 },
    shine: { cx: 30.8, cy: 15.8, rx: 3.8, ry: 2.4, rot: -28 },
  },
  fluff: {
    body: (fill) => BODY_SHAPES(fill, <>
      <circle cx="20.5" cy="39" r="10.2" />
      <circle cx="43" cy="39" r="10.2" />
      <circle cx="31.5" cy="37.5" r="11.6" />
      <rect x="11" y="36.5" width="42" height="15.5" rx="7.5" />
      <circle cx="34.5" cy="22.5" r="10.8" />
      <circle cx="26.8" cy="17.6" r="5.2" />
      <circle cx="42.2" cy="17.6" r="5.2" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="20" cy="41.5" rx="7" ry="5.2" transform="rotate(-14 20 41.5)" />
      <ellipse cx="45" cy="41.5" rx="7" ry="5.2" transform="rotate(14 45 41.5)" />
    </>),
    extras: ({ bill }) => <>
      <Feet bill={bill} y={53} left={27} right={37} rx={4.4} ry={1.9} />
      <Bill x={43.6} y={22.8} scale={0.9} bill={bill} />
    </>,
    face: { x: 33.4, y: 20.6, gap: 8.4, scale: 0.98 },
    shine: { cx: 30.6, cy: 17, rx: 3.8, ry: 2.5, rot: -28 },
  },
};

function Eyes({ face, mood, ink, feel, gaze, blinkNonce }: {
  face: FaceSpec; mood: FaceMood; ink: string; feel: number; gaze: MarkGaze | null; blinkNonce: number;
}) {
  const scale = face.scale ?? 1;
  const dx = (gaze?.x ?? 0) * 1.1, dy = (gaze?.y ?? 0) * 0.9;
  const positions = [face.x - face.gap / 2, face.x + face.gap / 2];
  if (mood === "sleepy" || mood === "waking") {
    return <g stroke={ink} strokeWidth={1.5 * scale} strokeLinecap="round" fill="none">
      {positions.map((cx, i) => <path key={i} d={`M${cx - 3 * scale} ${face.y + 2.4} q ${3 * scale} 2.6 ${6 * scale} 0`} />)}
    </g>;
  }
  if (mood === "happy") {
    return <g stroke={ink} strokeWidth={1.6 * scale} strokeLinecap="round" fill="none">
      {positions.map((cx, i) => <path key={i} d={`M${cx - 3.1 * scale} ${face.y + 1} q ${3.1 * scale} -4.4 ${6.2 * scale} 0`} />)}
    </g>;
  }
  if (mood === "sad") {
    return <g>
      {positions.map((cx, i) => <g key={i}>
        <ellipse cx={cx} cy={face.y} rx={2.6 * scale} ry={3 * scale} fill={ink} />
        <circle cx={cx - 0.8 * scale} cy={face.y - 1 * scale} r={0.78 * scale} fill="#fff" />
        <path d={`M${cx - 3 * scale} ${face.y - 4.4} l ${6 * scale} 1.4`} stroke={ink} strokeWidth={1.3} strokeLinecap="round" />
      </g>)}
    </g>;
  }
  if (mood === "focus") {
    return <g>
      {positions.map((cx, i) => <g key={i}>
        <path d={`M${cx - 2.8 * scale} ${face.y - 1.2} h ${5.6 * scale} a ${2.8 * scale} ${2.8 * scale} 0 0 1 -${5.6 * scale} 0z`} fill={ink} transform={`translate(${dx} ${2 + dy})`} />
        <path d={`M${cx - 2.8 * scale} ${face.y - 1.6} h ${5.6 * scale}`} stroke={ink} strokeWidth={1.2} strokeLinecap="round" transform={`translate(${dx} ${1 + dy})`} />
      </g>)}
    </g>;
  }
  if (mood === "wide") {
    return <g>
      {positions.map((cx, i) => <g key={i}>
        <circle cx={cx} cy={face.y} r={3.4 * scale} fill={ink} />
        <circle cx={cx - 1 * scale} cy={face.y - 1.2 * scale} r={1.1 * scale} fill="#fff" />
      </g>)}
    </g>;
  }
  if (mood === "puzzled") {
    return <g>
      <circle cx={positions[0]!} cy={face.y} r={3.1 * scale} fill={ink} />
      <circle cx={positions[0]! - 0.85 * scale} cy={face.y - 1 * scale} r={0.85 * scale} fill="#fff" />
      <circle cx={positions[1]!} cy={face.y + 0.3} r={2.1 * scale} fill={ink} />
      <circle cx={positions[1]! - 0.55 * scale} cy={face.y - 0.3} r={0.58 * scale} fill="#fff" />
      <path d={`M${positions[1]! - 3 * scale} ${face.y - 4.4} l ${6 * scale} -1.2`} stroke={ink} strokeWidth={1.2} strokeLinecap="round" />
    </g>;
  }
  // rest: glossy dark eyes with a bright shine and a soft lower glint (restarted whenever blinkNonce changes)
  return <g key={blinkNonce}>
    {positions.map((cx, i) => (
      <g key={i} className={feel > 0 ? "clay-duck-eye clay-duck-blink" : "clay-duck-eye"} style={{ transformOrigin: `${cx}px ${face.y}px`, animationDelay: `${i ? 0.04 : 0}s` }}>
        <ellipse cx={cx} cy={face.y} rx={3.15 * scale} ry={3.55 * scale} fill={ink} />
        <circle cx={cx - 1.05 * scale + dx * 0.35} cy={face.y - 1.35 * scale + dy * 0.35} r={1.18 * scale} fill="#fff" />
        <circle cx={cx + 1.1 * scale + dx * 0.35} cy={face.y + 1.25 * scale + dy * 0.35} r={0.55 * scale} fill="#fff" opacity=".6" />
      </g>
    ))}
  </g>;
}

/** One of DuckBot's clay ducks: a smooth, rounded 3D-style duck with soft gradients, a glossy highlight and a
 * squashy shadow. Purely presentational; DuskMark supplies the state, colour, size and reactions. */
export const ClayDuck = forwardRef<ClayDuckHandle, {
  shape: string;
  colour: string;
  eyes?: string;
  state?: string;
  size?: number;
  animated?: boolean;
  gaze?: MarkGaze | null;
  className?: string;
  style?: CSSProperties;
}>(function ClayDuck({ shape, colour, eyes, state, size = 44, animated = true, gaze = null, className, style }, ref) {
  const key = (DUCK_BODY_IDS as readonly string[]).includes(shape) ? shape as DuckBodyId : "quack";
  const variant = VARIANTS[key];
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [motion, setMotion] = useState<{ kind: ClayDuckMotion; nonce: number; duration?: number } | null>(null);
  const [blinkNonce, setBlinkNonce] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const play = (kind: ClayDuckMotion, duration?: number) => {
    setMotion((current) => ({ kind, nonce: (current?.nonce ?? 0) + 1, duration }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { setMotion(null); timer.current = null; }, duration ?? (kind === "spin" ? 700 : 520));
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useImperativeHandle(ref, () => ({
    blink: () => setBlinkNonce((n) => n + 1),
    spin: (durationMs?: number) => play("spin", durationMs ?? 700),
    poke: () => play("hop"),
    play: (kind: ClayDuckMotion) => play(kind),
  }), []);

  const mood = moodOf(state);
  const ink = eyes || "#2b2018";
  const ids = {
    clip: `${uid}-clip`,
    shade: `${uid}-shade`,
    bill: `${uid}-bill`,
    water: `${uid}-water`,
    wood: `${uid}-wood`,
    leaf: `${uid}-leaf`,
  };
  const motionClass = motion && animated ? `clay-duck-${motion.kind}` : "";
  return (
    <span
      className={className}
      style={{ display: "inline-block", position: "relative", width: size, height: size, flexShrink: 0, ...style }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} role={undefined} aria-hidden="true" overflow="visible" className="clay-duck-svg">
        <defs>
          <clipPath id={ids.clip}>{variant.body("#000")}</clipPath>
          <radialGradient id={ids.shade} cx="34%" cy="24%" r="82%">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".62" />
            <stop offset=".42" stopColor="#ffffff" stopOpacity=".10" />
            <stop offset=".72" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity=".34" />
          </radialGradient>
          <linearGradient id={ids.bill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc46b" />
            <stop offset=".55" stopColor="#fb9a3c" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
          <linearGradient id={ids.water} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#93e3ff" />
            <stop offset="1" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id={ids.wood} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8a26b" />
            <stop offset="1" stopColor="#9a6438" />
          </linearGradient>
          <linearGradient id={ids.leaf} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#86efac" />
            <stop offset="1" stopColor="#22c55e" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56.4" rx="18" ry="3.2" fill="#000" opacity=".16" />
        <g key={motion?.nonce ?? 0} className={motionClass} style={{ transformOrigin: "32px 48px", transformBox: "view-box" }}>
          <g className={animated ? "clay-duck-breathe" : undefined} style={{ transformOrigin: "32px 52px", transformBox: "view-box" }}>
            {variant.ground?.(ids)}
            {variant.body(colour)}
            {variant.body(`url(#${ids.shade})`)}
            {variant.front?.(colour)}
            {variant.front?.(`url(#${ids.shade})`)}
            {variant.decor?.(ids)}
            {variant.extras(ids)}
            {/* gloss and cheeks stay inside the duck's silhouette: no stray blob can peek out on dark backgrounds */}
            <g clipPath={`url(#${ids.clip})`}>
              <ellipse
                cx={variant.shine.cx}
                cy={variant.shine.cy}
                rx={variant.shine.rx}
                ry={variant.shine.ry}
                fill="#fff"
                opacity=".3"
                transform={variant.shine.rot ? `rotate(${variant.shine.rot} ${variant.shine.cx} ${variant.shine.cy})` : undefined}
              />
              {variant.cheeks !== false && <>
                <ellipse
                  cx={variant.face.x - (variant.face.gap ?? 8) / 2 - 3.6}
                  cy={variant.face.y + 4.4}
                  rx="2.7" ry="1.5" fill="#ff7a59" opacity=".32"
                />
                <ellipse
                  cx={variant.face.x + (variant.face.gap ?? 8) / 2 + 3.6}
                  cy={variant.face.y + 4.4}
                  rx="2.7" ry="1.5" fill="#ff7a59" opacity=".32"
                />
              </>}
            </g>
            <Eyes face={variant.face} mood={mood} ink={ink} feel={animated ? 1 : 0} gaze={gaze} blinkNonce={blinkNonce} />
          </g>
        </g>
      </svg>
    </span>
  );
});
