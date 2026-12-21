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

interface Variant {
  /** the clay body shapes, filled with the bot's colour (or the shared sheen overlay) */
  body: (fill: string) => ReactNode;
  /** shapes in front of the body, also filled with the bot's colour / sheen */
  front?: (fill: string) => ReactNode;
  /** fixed extras: bill, feet, puddle, nest, droplets */
  extras: (ids: { bill: string; water: string; wood: string; leaf: string }) => ReactNode;
  face: FaceSpec;
}

const BODY_SHAPES = (fill: string, children: ReactNode) => <g style={{ fill }}>{children}</g>;

const VARIANTS: Record<DuckBodyId, Variant> = {
  quack: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M15 36c-5-3-9-8-8-14 4 2 8 5 11 9z" />
      <ellipse cx="31" cy="39" rx="19" ry="14.5" />
      <circle cx="36" cy="24" r="12" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="25" cy="41" rx="9" ry="6.5" transform="rotate(-18 25 41)" />),
    extras: ({ bill }) => <>
      <ellipse cx="27" cy="53.2" rx="5" ry="2" fill={bill} />
      <ellipse cx="38" cy="53.2" rx="5" ry="2" fill={bill} />
      <path d="M45 23.4c6.6-1.6 11.8-.4 12.6 3 .8 3.4-3.6 6.2-11.4 5.6z" fill={`url(#${bill})`} />
      <circle cx="50.5" cy="26" r="0.9" fill="#7c2d12" opacity=".5" />
    </>,
    face: { x: 34, y: 22, gap: 8.4 },
  },
  puddle: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M19 37c-4-3-7-8-5-12 3 2 6 4 8 7z" />
      <ellipse cx="32" cy="34" rx="17" ry="14" />
      <circle cx="34" cy="22" r="10.5" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="25" cy="36" rx="7.5" ry="5.4" transform="rotate(-16 25 36)" />),
    extras: ({ bill, water }) => <>
      <ellipse cx="32" cy="48.5" rx="25" ry="6.6" fill={`url(#${water})`} />
      <ellipse cx="32" cy="49" rx="18" ry="3.4" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" />
      <ellipse cx="42" cy="48.6" rx="4" ry="1.6" fill={bill} />
      <path d="M41.5 21.4c5.6-1.3 9.8-.2 10.4 2.7.7 2.9-3.1 5.2-9.5 4.7z" fill={`url(#${bill})`} />
    </>,
    face: { x: 33, y: 20, gap: 7.6 },
  },
  duckling: {
    body: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="31" cy="40" rx="15.5" ry="12.6" />
      <circle cx="34" cy="25" r="12" />
      <path d="M33 13.5c0-3.2 2.6-5.4 5-4.6-1.8 1.2-2 3-1.2 4.6z" />
      <path d="M30.5 14c-1.6-2.8-4.6-3.8-6.4-2.3 1.8.6 3 2 3.4 3.9z" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24" cy="41" rx="7.4" ry="5.4" transform="rotate(-16 24 41)" />),
    extras: ({ bill }) => <>
      <ellipse cx="27" cy="52" rx="4.2" ry="1.8" fill={bill} />
      <ellipse cx="36" cy="52" rx="4.2" ry="1.8" fill={bill} />
      <path d="M43 24.4c5.2-1.4 9.4-.4 10 2.4.7 2.8-3 5-9 4.5z" fill={`url(#${bill})`} />
    </>,
    face: { x: 34, y: 24, gap: 8.4, scale: 0.94 },
  },
  mallard: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M15 37c-5-2.6-9-7.4-8.4-13.4 4 1.8 8 4.8 11.2 8.8z" />
      <ellipse cx="31" cy="39.5" rx="18" ry="14" />
      <circle cx="36" cy="23.5" r="11.5" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="25" cy="41.5" rx="9" ry="6.2" transform="rotate(-18 25 41.5)" />
      <path d="M24 23c4 3.4 12 4.4 18.5 1.8-.6 4-5 6.6-12.2 6.2-4.6-.2-7.6-2.2-9-4.4z" opacity=".28" />
    </>),
    extras: ({ bill }) => <>
      <path d="M25 28.5c5.2 3 14.6 3.6 21.4.8l.4 3.4c-7 3-17.2 2.4-22.2-.8z" fill="#f8fafc" opacity=".92" />
      <ellipse cx="27" cy="53.2" rx="5" ry="2" fill={bill} />
      <ellipse cx="38" cy="53.2" rx="5" ry="2" fill={bill} />
      <path d="M45 22.8c6.4-1.6 11.6-.4 12.4 3 .8 3.3-3.5 6-11.2 5.4z" fill={`url(#${bill})`} />
    </>,
    face: { x: 34, y: 21.5, gap: 8.2 },
  },
  splash: {
    body: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="32" cy="36" rx="16.5" ry="13.5" />
      <circle cx="34" cy="24" r="10" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="25" cy="38" rx="7.6" ry="5.4" transform="rotate(-16 25 38)" />),
    extras: ({ bill, water }) => <>
      <path d="M5 47c4-4.4 8.4-2.6 11.4-5.6 3.4 3.6 7 2.6 10 5.4 3.4-4 8.6-3.8 11.6-6.6 3 3 6.6 2.8 9.6 5.6 2.6-2.6 5.4-3.6 9-4.6v10.4H5z" fill={`url(#${water})`} opacity=".92" />
      <path d="M17 16.2c-.4-4 2.6-6.8 5.6-6.2 1 3.4-1.2 6.6-5.6 6.2z" fill={`url(#${water})`} />
      <path d="M44 12.2c.2-3.4 3.2-5.4 5.8-4.4.4 3-1.8 5.2-5.8 4.4z" fill={`url(#${water})`} />
      <circle cx="33" cy="8.4" r="1.8" fill={`url(#${water})`} />
      <path d="M41.5 23.4c5.6-1.4 9.8-.2 10.4 2.7.7 2.9-3 5.2-9.4 4.7z" fill={`url(#${bill})`} />
    </>,
    face: { x: 33, y: 22, gap: 7.6 },
  },
  nest: {
    body: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="32" cy="33.5" rx="15.5" ry="13.5" />
      <circle cx="34" cy="21.5" r="10" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.6" cy="35.5" rx="7.2" ry="5.2" transform="rotate(-16 24.6 35.5)" />),
    extras: ({ bill, wood }) => <>
      <ellipse cx="32" cy="45" rx="24" ry="8.4" fill={`url(#${wood})`} />
      <ellipse cx="32" cy="43.4" rx="18" ry="5.6" fill="#3f2411" opacity=".28" />
      <path d="M10 45.6c7 3.4 37 3.4 44 0M13 49c5.4 2.4 32.6 2.4 38 0" fill="none" stroke="#6b3f1d" strokeOpacity=".5" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M41 20.4c5.6-1.3 9.8-.2 10.4 2.7.7 2.9-3.1 5.2-9.6 4.7z" fill={`url(#${bill})`} />
    </>,
    face: { x: 33, y: 20, gap: 7.6 },
  },
  rubber: {
    body: (fill) => BODY_SHAPES(fill, <>
      <path d="M14 37c-5-1.6-9.4-5.6-10-11.4 4.6 1 9 3.6 12.6 7.6z" />
      <ellipse cx="29" cy="37.5" rx="18.5" ry="12.8" />
      <circle cx="38" cy="22.5" r="11" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="23" cy="39.5" rx="8.6" ry="5.8" transform="rotate(-14 23 39.5)" />),
    extras: ({ bill }) => <>
      <ellipse cx="27" cy="51" rx="4.6" ry="1.9" fill={bill} />
      <path d="M46 21.8c7.4-2 13.4-.8 14 2.8.7 3.8-5 6.8-14 6z" fill={`url(#${bill})`} />
      <circle cx="52.4" cy="24.6" r=".9" fill="#7c2d12" opacity=".5" />
    </>,
    face: { x: 36, y: 21, gap: 8.2 },
  },
  plop: {
    body: (fill) => BODY_SHAPES(fill, <ellipse cx="32" cy="35" rx="18.5" ry="17" />),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="19" cy="38" rx="5.6" ry="7.4" transform="rotate(14 19 38)" />
      <ellipse cx="46" cy="38" rx="5.6" ry="7.4" transform="rotate(-14 46 38)" />
    </>),
    extras: ({ bill }) => <>
      <ellipse cx="27" cy="53.2" rx="4.4" ry="1.9" fill={bill} />
      <ellipse cx="37" cy="53.2" rx="4.4" ry="1.9" fill={bill} />
      <path d="M36 32.6c5-1.2 8.8-.2 9.4 2.4.6 2.6-2.8 4.6-8.6 4.2z" fill={`url(#${bill})`} />
    </>,
    face: { x: 30, y: 31, gap: 8.4, scale: 1.02 },
  },
  pond: {
    body: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="32" cy="31" rx="15" ry="12.5" />
      <circle cx="34" cy="21" r="9.6" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <ellipse cx="24.4" cy="33" rx="7" ry="5.2" transform="rotate(-16 24.4 33)" />),
    extras: ({ bill, leaf }) => <>
      <ellipse cx="32" cy="47.5" rx="25" ry="6.8" fill={`url(#${leaf})`} />
      <path d="M40 45.6l8.6 2.4-8.2 2.2z" fill="#16a34a" opacity=".7" />
      <ellipse cx="20" cy="21" rx="3.2" ry="1.8" fill="#fbcfe8" transform="rotate(-24 20 21)" />
      <circle cx="20" cy="21.4" r="1.1" fill="#fde68a" />
      <ellipse cx="42" cy="17.4" rx="2.6" ry="1.5" fill="#fbcfe8" transform="rotate(20 42 17.4)" />
      <path d="M41.5 20.4c5.2-1.3 9.2-.2 9.8 2.5.6 2.8-2.9 5-8.9 4.5z" fill={`url(#${bill})`} />
    </>,
    face: { x: 33, y: 19.4, gap: 7.4 },
  },
  fluff: {
    body: (fill) => BODY_SHAPES(fill, <>
      <circle cx="20.5" cy="38.5" r="10.4" />
      <circle cx="31" cy="29.5" r="12.6" />
      <circle cx="42.5" cy="38" r="10.4" />
      <rect x="11" y="36" width="42" height="16" rx="8" />
    </>),
    front: (fill) => BODY_SHAPES(fill, <>
      <ellipse cx="20" cy="41.5" rx="7" ry="5.2" transform="rotate(-14 20 41.5)" />
      <ellipse cx="45" cy="41.5" rx="7" ry="5.2" transform="rotate(14 45 41.5)" />
    </>),
    extras: ({ bill }) => <>
      <ellipse cx="27" cy="53.2" rx="4.4" ry="1.9" fill={bill} />
      <ellipse cx="37" cy="53.2" rx="4.4" ry="1.9" fill={bill} />
      <path d="M36.5 31.4c5-1.2 8.8-.2 9.4 2.4.6 2.6-2.8 4.6-8.6 4.2z" fill={`url(#${bill})`} />
    </>,
    face: { x: 31, y: 30, gap: 8.6, scale: 1.02 },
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
        <ellipse cx={cx} cy={face.y} rx={2.4 * scale} ry={2.7 * scale} fill={ink} />
        <circle cx={cx - 0.7 * scale} cy={face.y - 0.9 * scale} r={0.7 * scale} fill="#fff" />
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
        <circle cx={cx} cy={face.y} r={3.3 * scale} fill={ink} />
        <circle cx={cx - 1 * scale} cy={face.y - 1.1 * scale} r={1.05 * scale} fill="#fff" />
      </g>)}
    </g>;
  }
  if (mood === "puzzled") {
    return <g>
      <circle cx={positions[0]!} cy={face.y} r={2.9 * scale} fill={ink} />
      <circle cx={positions[0]! - 0.8 * scale} cy={face.y - 0.9 * scale} r={0.8 * scale} fill="#fff" />
      <circle cx={positions[1]!} cy={face.y + 0.3} r={2 * scale} fill={ink} />
      <circle cx={positions[1]! - 0.5 * scale} cy={face.y - 0.3} r={0.55 * scale} fill="#fff" />
      <path d={`M${positions[1]! - 3 * scale} ${face.y - 4.4} l ${6 * scale} -1.2`} stroke={ink} strokeWidth={1.2} strokeLinecap="round" />
    </g>;
  }
  // rest: glossy round eyes with a soft blink (restarted whenever blinkNonce changes)
  return <g key={blinkNonce}>
    {positions.map((cx, i) => (
      <g key={i} className={feel > 0 ? "clay-duck-eye clay-duck-blink" : "clay-duck-eye"} style={{ transformOrigin: `${cx}px ${face.y}px`, animationDelay: `${i ? 0.04 : 0}s` }}>
        <ellipse cx={cx} cy={face.y} rx={2.9 * scale} ry={3.3 * scale} fill={ink} />
        <circle cx={cx - 0.9 * scale + dx * 0.35} cy={face.y - 1.2 * scale + dy * 0.35} r={1.05 * scale} fill="#fff" />
        <circle cx={cx + 0.9 * scale + dx * 0.35} cy={face.y + 1.1 * scale + dy * 0.35} r={0.55 * scale} fill="#fff" opacity=".55" />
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
  const uid = useId().replace(/[:]/g, "");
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
          <radialGradient id={ids.shade} cx="34%" cy="24%" r="82%">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".62" />
            <stop offset=".42" stopColor="#ffffff" stopOpacity=".10" />
            <stop offset=".72" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity=".34" />
          </radialGradient>
          <linearGradient id={ids.bill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc46b" />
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
            {variant.extras(ids)}
            {variant.body(colour)}
            {variant.body(`url(#${ids.shade})`)}
            {variant.front?.(colour)}
            {variant.front?.(`url(#${ids.shade})`)}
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
            <Eyes face={variant.face} mood={mood} ink={ink} feel={animated ? 1 : 0} gaze={gaze} blinkNonce={blinkNonce} />
            {/* soft clay specular highlight */}
            <ellipse cx="24" cy="18" rx="8.6" ry="5.2" fill="#fff" opacity=".22" transform="rotate(-28 24 18)" />
          </g>
        </g>
      </svg>
    </span>
  );
});
