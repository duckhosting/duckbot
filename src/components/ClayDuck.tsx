import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { DEFAULT_DUCK_BODY, DUCK_BODY_IDS, type DuckBodyId } from "../../shared/duck-bodies";
import type { MarkGaze } from "./mascot-engine";

/** The soft motions a clay shape plays when poked or answering an app moment. */
export type ClayDuckMotion = "hop" | "spin" | "wiggle" | "nod" | "squish" | "pulse";

export interface ClayDuckHandle {
  blink: () => void;
  spin: (durationMs?: number) => void;
  poke: () => void;
  play: (motion: ClayDuckMotion) => void;
}

/** Pixel states that change how the shape's face reads. */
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
interface VisorSpec { x: number; y: number; w: number; h: number; r: number }

interface Variant {
  /** "clay": soft matte companion with dark eyes and rosy cheeks; "bot": clay shell with a glossy dark visor. */
  kind: "clay" | "bot";
  /** the silhouette, filled with the bot's colour, the shared sheen and the clip */
  body: (fill: string) => ReactNode;
  /** gloss on the body, clipped to the silhouette so it never shows outside the shape */
  shine: ShineSpec;
  face: FaceSpec;
  cheeks?: boolean;
  groundRx?: number;
  /** the mini-bot's dark screen */
  visor?: VisorSpec;
  /** the glowing eyes on the visor: tall pills, round dots, or happy arcs at rest */
  glow?: "pill" | "dot" | "arc";
  glowColour?: string;
  /** a tiny glowing smile on the visor */
  smile?: boolean;
  /** parts drawn after the sheen, outside the silhouette: the antenna bulb */
  extras?: (glow: string) => ReactNode;
  /** parts painted after the sheen, clipped inside the silhouette: the dome's base shade */
  inside?: (colour: string) => ReactNode;
}

/** Path helpers: every part of a silhouette is written clockwise so one `<path>` unions them with no seam inside. */
const circlePath = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
const ellipsePath = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
const roundRectPath = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

const BOT_GLOW = "#8ff3ff";
const BOT_WARM_GLOW = "#fff0bf";

const VARIANTS: Record<DuckBodyId, Variant> = {
  // ── 5 soft-clay companions ──────────────────────────────────────────────
  pebble: {
    kind: "clay",
    body: (fill) => <path style={{ fill }} d="M31.2 10.8C42.8 10.4 55.4 19.8 55.4 34.4 55.4 47.6 46 54.8 32.2 54.8 18 54.8 8.6 47 8.8 34.8 9 21.4 19.6 11.2 31.2 10.8Z" />,
    face: { x: 32, y: 32, gap: 10.6 },
    shine: { cx: 25.2, cy: 20, rx: 8, ry: 4.2, rot: -28 },
    cheeks: true,
    groundRx: 17.5,
  },
  cloud: {
    kind: "clay",
    body: (fill) => <path style={{ fill }} d={[
      circlePath(20.5, 26, 10.4), circlePath(32, 20, 12), circlePath(43.5, 26, 10.4),
      circlePath(15.5, 38, 9.8), circlePath(48.5, 38, 9.8), ellipsePath(32, 39, 21.5, 13.5),
    ].join("")} />,
    face: { x: 32, y: 34, gap: 11 },
    shine: { cx: 24, cy: 22.6, rx: 7, ry: 3.6, rot: -24 },
    cheeks: true,
    groundRx: 19,
  },
  cube: {
    kind: "clay",
    body: (fill) => <path style={{ fill }} d="M32 11C45.6 11 53 17.4 53 32.2 53 47 45.6 53.4 32 53.4 18.4 53.4 11 47 11 32.2 11 17.4 18.4 11 32 11Z" />,
    face: { x: 32, y: 31.4, gap: 10.6 },
    shine: { cx: 24.8, cy: 19.4, rx: 7.4, ry: 3.8, rot: -24 },
    cheeks: true,
    groundRx: 18,
  },
  clover: {
    kind: "clay",
    body: (fill) => <path style={{ fill }} d={[
      circlePath(21.5, 22, 12.2), circlePath(42.5, 22, 12.2),
      circlePath(21.5, 41.6, 12.6), circlePath(42.5, 41.6, 12.6), circlePath(32, 32, 16.5),
    ].join("")} />,
    face: { x: 32, y: 32.4, gap: 10.4 },
    shine: { cx: 25, cy: 22, rx: 7, ry: 3.8, rot: -28 },
    cheeks: true,
    groundRx: 19,
  },
  cat: {
    kind: "clay",
    body: (fill) => <path style={{ fill }} d={[
      "M13.6 25.6C11.6 19 12 12.6 15.6 9.8 19.8 10.4 26.6 13.4 30.6 16.8Z",
      "M50.4 25.6L33.4 16.8C37.4 13.4 44.2 10.4 48.4 9.8 52 12.6 52.4 19 50.4 25.6Z",
      "M32 12.4C44.4 12.4 55 23 55 36.6 55 47 46.6 53.8 32 53.8 17.4 53.8 9 47 9 36.6 9 23 19.6 12.4 32 12.4Z",
    ].join("")} />,
    face: { x: 32, y: 34.6, gap: 11 },
    shine: { cx: 24.6, cy: 22, rx: 7.5, ry: 3.8, rot: -26 },
    cheeks: true,
    groundRx: 18,
  },

  // ── 5 sleek mini-bots ───────────────────────────────────────────────────
  orb: {
    kind: "bot",
    body: (fill) => <path style={{ fill }} d={[
      roundRectPath(5.4, 28.4, 7.4, 13.6, 3.7), roundRectPath(51.2, 28.4, 7.4, 13.6, 3.7),
      roundRectPath(30.9, 7.2, 2.2, 10, 1.1), circlePath(32, 34, 20.4),
    ].join("")} />,
    shine: { cx: 23.4, cy: 20, rx: 7, ry: 3.8, rot: -32 },
    face: { x: 32, y: 34.3, gap: 11 },
    visor: { x: 17.4, y: 24.6, w: 29.2, h: 19.4, r: 9.7 },
    glow: "pill",
    glowColour: BOT_GLOW,
    extras: (glow) => <g>
      <circle cx="32" cy="6" r="4.4" fill={glow} opacity=".26" />
      <circle cx="32" cy="6" r="2.6" fill={glow} />
      <circle cx="31.3" cy="5.3" r=".9" fill="#fff" opacity=".85" />
    </g>,
    groundRx: 18,
  },
  cubebot: {
    kind: "bot",
    body: (fill) => <path style={{ fill }} d="M32 10.6C46.6 10.6 53.6 17.4 53.6 32 53.6 46.6 46.6 53.4 32 53.4 17.4 53.4 10.4 46.6 10.4 32 10.4 17.4 17.4 10.6 32 10.6Z" />,
    shine: { cx: 24, cy: 18.8, rx: 7.2, ry: 3.4, rot: -24 },
    face: { x: 32, y: 32, gap: 12.4 },
    visor: { x: 15.2, y: 19.6, w: 33.6, h: 25, r: 11.5 },
    glow: "pill",
    glowColour: BOT_WARM_GLOW,
    extras: (glow) => <g fill={glow}>
      {[[17.6, 18.8], [46.4, 18.8], [17.6, 45.2], [46.4, 45.2]].map(([x, y]) => <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r="2.8" fill="#000" opacity=".18" />
        <circle cx={x} cy={y} r="2.3" opacity=".92" />
        <circle cx={x! - 0.7} cy={y! - 0.8} r=".8" fill="#fff" opacity=".55" />
      </g>)}
    </g>,
    groundRx: 18,
  },
  headset: {
    kind: "bot",
    body: (fill) => <path style={{ fill }} d={[
      "M8.4 35.6A23.6 23.6 0 0 1 55.6 35.6L49.5 35.6A17.5 17.5 0 0 0 14.5 35.6Z",
      roundRectPath(4.6, 28.4, 9, 15.4, 4.5), roundRectPath(50.4, 28.4, 9, 15.4, 4.5),
      "M15.2 26C13.2 19.6 13.8 13.6 17.2 11.2 20.8 11.8 26.2 14.4 29.2 17.2Z",
      "M48.8 26L34.8 17.2C37.8 14.4 43.2 11.8 46.8 11.2 50.2 13.6 50.8 19.6 48.8 26Z",
      circlePath(32, 35.6, 18.8),
    ].join("")} />,
    shine: { cx: 23.6, cy: 22.6, rx: 6.6, ry: 3.4, rot: -30 },
    face: { x: 32, y: 34.4, gap: 11.6 },
    visor: { x: 16.8, y: 25, w: 30.4, h: 20, r: 10 },
    glow: "arc",
    glowColour: BOT_GLOW,
    smile: true,
    groundRx: 17.5,
  },
  dome: {
    kind: "bot",
    body: (fill) => <path style={{ fill }} d="M32 10C46.4 10 55.8 22 55.8 39 55.8 48.4 50.4 52.8 32 52.8 13.6 52.8 8.2 48.4 8.2 39 8.2 22 17.6 10 32 10Z" />,
    shine: { cx: 23.4, cy: 18.6, rx: 7.2, ry: 3.6, rot: -28 },
    face: { x: 32, y: 35, gap: 12.4 },
    visor: { x: 13.6, y: 26.4, w: 36.8, h: 17.4, r: 8.7 },
    glow: "pill",
    glowColour: BOT_GLOW,
    inside: () => <ellipse cx="32" cy="51.6" rx="21.4" ry="3.4" fill="#000" opacity=".2" />,
    groundRx: 19,
  },
  cloudbot: {
    kind: "bot",
    body: (fill) => <path style={{ fill }} d={[
      circlePath(21, 25, 9.6), circlePath(32, 20.4, 11.2), circlePath(43, 25, 9.6),
      circlePath(15.8, 37.4, 10.2), circlePath(48.2, 37.4, 10.2), ellipsePath(32, 38.4, 21.4, 13.2),
    ].join("")} />,
    shine: { cx: 25.4, cy: 17.4, rx: 6.6, ry: 3.4, rot: -22 },
    face: { x: 32, y: 35.2, gap: 10.6 },
    visor: { x: 18.4, y: 27.2, w: 27.2, h: 18.2, r: 9.1 },
    glow: "dot",
    glowColour: BOT_GLOW,
    smile: true,
    groundRx: 19,
  },
};

/** Soft-clay eyes: two glossy dark ovals with a bright shine, answering the bot's mood. */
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

/** Mini-bot visor eyes: glowing cyan or warm-white lights on the dark screen, answering the bot's mood. */
function BotEyes({ face, mood, shape, glow, feel, gaze, blinkNonce }: {
  face: FaceSpec; mood: FaceMood; shape: "pill" | "dot" | "arc"; glow: string; feel: number; gaze: MarkGaze | null; blinkNonce: number;
}) {
  const dx = (gaze?.x ?? 0) * 0.9, dy = (gaze?.y ?? 0) * 0.7;
  const positions = [face.x - face.gap / 2, face.x + face.gap / 2];
  // a happy-arc bot (the headset) wears its curved smiley eyes at rest too
  const shown: FaceMood = shape === "arc" && mood === "rest" ? "happy" : mood;
  const eyeWrap = (i: number, cx: number, body: ReactNode) => (
    <g key={i} className={feel > 0 ? "clay-duck-eye clay-duck-blink" : "clay-duck-eye"} style={{ transformOrigin: `${cx}px ${face.y}px`, animationDelay: `${i ? 0.04 : 0}s` }}>{body}</g>
  );
  if (shown === "happy") {
    return <g>{positions.map((cx, i) => eyeWrap(i, cx, <g>
      <path d={`M${cx - 3.7} ${face.y + 1.8} Q ${cx} ${face.y - 3.6} ${cx + 3.7} ${face.y + 1.8}`} fill="none" stroke={glow} strokeOpacity=".28" strokeWidth="4.6" strokeLinecap="round" />
      <path d={`M${cx - 3.4} ${face.y + 1.6} Q ${cx} ${face.y - 3.4} ${cx + 3.4} ${face.y + 1.6}`} fill="none" stroke={glow} strokeWidth="2.3" strokeLinecap="round" />
    </g>))}</g>;
  }
  if (shown === "sleepy" || shown === "waking") {
    return <g>{positions.map((cx, i) => eyeWrap(i, cx, <g>
      <path d={`M${cx - 3.4} ${face.y - 0.4} Q ${cx} ${face.y + 2.6} ${cx + 3.4} ${face.y - 0.4}`} fill="none" stroke={glow} strokeWidth="2.1" strokeLinecap="round" opacity=".9" />
    </g>))}</g>;
  }
  if (shown === "wide") {
    return <g>{positions.map((cx, i) => eyeWrap(i, cx, <g>
      <circle cx={cx + dx * 0.3} cy={face.y + dy * 0.3} r="5" fill={glow} opacity=".22" />
      <circle cx={cx + dx * 0.3} cy={face.y + dy * 0.3} r="3.6" fill={glow} />
      <circle cx={cx - 1 + dx * 0.3} cy={face.y - 1.2 + dy * 0.3} r="1.2" fill="#fff" opacity=".85" />
    </g>))}</g>;
  }
  if (shown === "sad") {
    return <g>{positions.map((cx, i) => eyeWrap(i, cx, <g>
      <rect x={cx - 2 + dx * 0.3} y={face.y - 2.6 + dy * 0.3} width="4" height="6.4" rx="2" fill={glow} opacity=".9" />
      <path d={`M${cx - 2.9} ${face.y - 5} l 5.8 1.6`} stroke={glow} strokeWidth="1.5" strokeLinecap="round" />
    </g>))}</g>;
  }
  if (shown === "focus") {
    return <g>{positions.map((cx, i) => eyeWrap(i, cx, <g transform={`translate(${dx * 0.4} ${1.2 + dy * 0.4})`}>
      <path d={`M${cx - 2.2} ${face.y - 0.8} h 4.4 a 2.2 2.2 0 0 1 -4.4 0z`} fill={glow} />
      <path d={`M${cx - 2.8} ${face.y - 1.8} h 5.6`} stroke={glow} strokeWidth="1.5" strokeLinecap="round" />
    </g>))}</g>;
  }
  if (shown === "puzzled") {
    return <g>
      {eyeWrap(0, positions[0]!, <g>
        <rect x={positions[0]! - 2.2} y={face.y - 4.6} width="4.4" height="9.2" rx="2.2" fill={glow} />
        <ellipse cx={positions[0]! - 0.6} cy={face.y - 2.4} rx="1" ry="1.8" fill="#fff" opacity=".8" />
      </g>)}
      {eyeWrap(1, positions[1]!, <g>
        <circle cx={positions[1]! + 0.2} cy={face.y + 0.4} r="2.4" fill={glow} />
        <path d={`M${positions[1]! - 2.8} ${face.y - 4.4} l 5.6 -1.2`} stroke={glow} strokeWidth="1.4" strokeLinecap="round" />
      </g>)}
    </g>;
  }
  // rest: glowing pills or dots, each with a lit core and a soft halo (restarted whenever blinkNonce changes)
  return <g key={blinkNonce}>
    {positions.map((cx, i) => eyeWrap(i, cx, shape === "dot" ? (
      <g>
        <circle cx={cx + dx * 0.3} cy={face.y + dy * 0.3} r="4.8" fill={glow} opacity=".22" />
        <circle cx={cx + dx * 0.3} cy={face.y + dy * 0.3} r="3.2" fill={glow} />
        <circle cx={cx - 0.9 + dx * 0.3} cy={face.y - 1.1 + dy * 0.3} r="1.1" fill="#fff" opacity=".85" />
      </g>
    ) : (
      <g>
        <rect x={cx - 3.4 + dx * 0.3} y={face.y - 6.2 + dy * 0.3} width="6.8" height="12.4" rx="3.4" fill={glow} opacity=".22" />
        <rect x={cx - 2.3 + dx * 0.3} y={face.y - 4.8 + dy * 0.3} width="4.6" height="9.6" rx="2.3" fill={glow} />
        <rect x={cx - 1.5 + dx * 0.3} y={face.y - 3.8 + dy * 0.3} width="2" height="4" rx="1" fill="#fff" opacity=".78" />
      </g>
    )))}
  </g>;
}

/** One of DuckBot's clay shapes or mini-bots: a smooth, rounded 3D-style companion with soft gradients, a glossy
 * highlight and a squashy shadow. Purely presentational; DuskMark supplies the state, colour, size and reactions. */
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
  const key = (DUCK_BODY_IDS as readonly string[]).includes(shape) ? shape as DuckBodyId : DEFAULT_DUCK_BODY;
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
  const glow = variant.glowColour ?? BOT_GLOW;
  const ids = {
    clip: `${uid}-clip`,
    shade: `${uid}-shade`,
    screen: `${uid}-screen`,
    visor: `${uid}-visor`,
  };
  const visor = variant.visor;
  const motionClass = motion && animated ? `clay-duck-${motion.kind}` : "";
  return (
    <span
      className={className}
      style={{ display: "inline-block", position: "relative", width: size, height: size, flexShrink: 0, ...style }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} role={undefined} aria-hidden="true" overflow="visible" className="clay-duck-svg">
        <defs>
          <clipPath id={ids.clip}>{variant.body("#000")}</clipPath>
          {visor && <clipPath id={ids.visor}><rect x={visor.x} y={visor.y} width={visor.w} height={visor.h} rx={visor.r} /></clipPath>}
          <radialGradient id={ids.shade} gradientUnits="userSpaceOnUse" cx="21" cy="13" r="56">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".62" />
            <stop offset=".42" stopColor="#ffffff" stopOpacity=".10" />
            <stop offset=".72" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity=".34" />
          </radialGradient>
          {visor && <linearGradient id={ids.screen} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a4a66" />
            <stop offset=".42" stopColor="#1a2233" />
            <stop offset="1" stopColor="#0a0e17" />
          </linearGradient>}
        </defs>
        <ellipse cx="32" cy="56.4" rx={variant.groundRx ?? 17.5} ry="3.1" fill="#000" opacity=".16" />
        <g key={motion?.nonce ?? 0} className={motionClass} style={{ transformOrigin: "32px 48px", transformBox: "view-box" }}>
          <g className={animated ? "clay-duck-breathe" : undefined} style={{ transformOrigin: "32px 52px", transformBox: "view-box" }}>
            {variant.body(colour)}
            {/* the sheen, gloss and cheeks are painted once inside the silhouette: no stray blob or seam on dark backgrounds */}
            <g clipPath={`url(#${ids.clip})`}>
              <rect x="0" y="0" width="64" height="64" fill={`url(#${ids.shade})`} />
              <ellipse
                cx={variant.shine.cx}
                cy={variant.shine.cy}
                rx={variant.shine.rx}
                ry={variant.shine.ry}
                fill="#fff"
                opacity={variant.kind === "clay" ? ".3" : ".24"}
                transform={variant.shine.rot ? `rotate(${variant.shine.rot} ${variant.shine.cx} ${variant.shine.cy})` : undefined}
              />
              {variant.inside?.(colour)}
              {variant.kind === "clay" && variant.cheeks !== false && <>
                <ellipse
                  cx={variant.face.x - variant.face.gap / 2 - 4} cy={variant.face.y + 4.6}
                  rx="2.9" ry="1.6" fill="#ff7a59" opacity=".34"
                />
                <ellipse
                  cx={variant.face.x + variant.face.gap / 2 + 4} cy={variant.face.y + 4.6}
                  rx="2.9" ry="1.6" fill="#ff7a59" opacity=".34"
                />
              </>}
            </g>
            {variant.extras?.(glow)}
            {visor && <>
              <rect x={visor.x} y={visor.y} width={visor.w} height={visor.h} rx={visor.r} fill={`url(#${ids.screen})`} />
              <g clipPath={`url(#${ids.visor})`}>
                <ellipse
                  cx={visor.x + visor.w * 0.3} cy={visor.y + visor.h * 0.25}
                  rx={visor.w * 0.24} ry={visor.h * 0.15}
                  fill="#fff" opacity=".16"
                  transform={`rotate(-9 ${visor.x + visor.w * 0.3} ${visor.y + visor.h * 0.25})`}
                />
                <rect x={visor.x} y={visor.y + visor.h * 0.72} width={visor.w} height={visor.h * 0.4} fill="#fff" opacity=".045" />
              </g>
            </>}
            {variant.kind === "bot" ? <>
              <BotEyes face={variant.face} mood={mood} shape={variant.glow ?? "pill"} glow={glow} feel={animated ? 1 : 0} gaze={gaze} blinkNonce={blinkNonce} />
              {variant.smile && (mood === "rest" || mood === "happy") && <path
                d={`M${variant.face.x - 2.7} ${variant.face.y + 6.7} Q ${variant.face.x} ${variant.face.y + 9.3} ${variant.face.x + 2.7} ${variant.face.y + 6.7}`}
                fill="none" stroke={glow} strokeWidth="1.9" strokeLinecap="round" opacity=".9"
              />}
            </> : (
              <Eyes face={variant.face} mood={mood} ink={ink} feel={animated ? 1 : 0} gaze={gaze} blinkNonce={blinkNonce} />
            )}
          </g>
        </g>
      </svg>
    </span>
  );
});
