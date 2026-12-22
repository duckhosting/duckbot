import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { MASCOT_INK, type MausColor } from "@/lib/mascot";
import { useHalloweenDressed, wornBody } from "@/lib/halloween-dress";
import type { MascotMotionPick } from "@/lib/mascot-motion";
import type { WorkingMood } from "@/lib/working-mood";
import type { WorkingLinePick } from "@/lib/working-line";
import { bodyShapeFor, type StoredBodyId } from "../../shared/bot-body";
import { avatarCropRadius, botAvatarProfile, clampAvatarFocus, clampAvatarZoom, mascotFaceInk, type BotAvatarCrop, type MascotFaceColor } from "../../shared/bot-avatar";
import { clayDuckFor } from "../../shared/duck-bodies";
import { ClayDuck } from "./ClayDuck";
import { usePrefersReducedMotion } from "./mascot-clock";

type WorkingBot = {
  id?: string;
  name?: string;
  color: MausColor;
  mascotBody?: StoredBodyId | null;
  mascotFaceColor?: MascotFaceColor | null;
  avatarUrl?: string | null;
  avatarCrop?: BotAvatarCrop;
  avatarZoom?: number;
  avatarFocusX?: number;
  avatarFocusY?: number;
};

/** The face the clay mascot wears for each mood. */
export const MOOD_STATE: Record<WorkingMood, string> = {
  thinking: "thinking",
  reading: "working",
  writing: "working",
  replying: "happy",
  running: "working",
  searching: "searching",
  browsing: "searching",
  waiting: "idle",
  error: "sad",
  done: "happy",
};

/** The bot's own clay shape or its uploaded picture at work, small enough to sit before a word: the same look as its
 * avatar elsewhere, bobbing gently while it thinks. No pixel sprites here. */
export function WorkingMascot({ bot, size, eyes, mood, className, line = "shipped", motion }: {
  bot: WorkingBot;
  size: number;
  eyes?: string;
  seed?: string;
  mood?: WorkingMood;
  className?: string;
  /** "current" moves by the CSS loops; "flat-gentle" marks the gentler motion. */
  motion?: MascotMotionPick;
  /** the lab's own clock for "flat-gentle", in ms */
  at?: number;
  line?: WorkingLinePick;
}) {
  const dressed = useHalloweenDressed();
  const reduced = usePrefersReducedMotion() || (typeof document !== "undefined" && document.documentElement.dataset.reducedMotion === "true");
  const profile = botAvatarProfile({ avatarUrl: bot.avatarUrl, avatarCrop: bot.avatarCrop });
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [profile.avatarUrl]);
  const flatImage = Boolean(profile.avatarUrl) && profile.avatarCrop !== "mascot" && !imageFailed;
  const shape = clayDuckFor(bodyShapeFor(wornBody(bot.mascotBody, bot.color, dressed)));
  const ink = MASCOT_INK[bot.color] ?? MASCOT_INK.green;
  const eyeInk = mascotFaceInk(bot.mascotFaceColor) ?? eyes ?? "#2b2018";
  const state = mood ? MOOD_STATE[mood] : "idle";
  const radius = avatarCropRadius(profile.avatarCrop);
  const zoom = clampAvatarZoom(bot.avatarZoom ?? 1);
  const origin = `${clampAvatarFocus(bot.avatarFocusX ?? 0.5) * 100}% ${clampAvatarFocus(bot.avatarFocusY ?? 0.5) * 100}%`;
  return (
    <span
      aria-hidden="true"
      data-working-mascot=""
      data-mood={mood}
      data-face={mood ? state : undefined}
      data-working-line={mood && line !== "shipped" ? line : undefined}
      data-motion={mood && motion && motion !== "current" ? motion : undefined}
      className={cn("relative inline-flex shrink-0 items-center justify-center", mood && !reduced && "working-mascot-clay-bob", className)}
      style={{ width: size, height: size }}
    >
      {flatImage && profile.avatarUrl ? (
        <span className="block size-full overflow-hidden bg-raised" style={{ borderRadius: radius }}>
          <img
            src={profile.avatarUrl}
            alt=""
            width={size}
            height={size}
            draggable={false}
            onError={() => setImageFailed(true)}
            className="block size-full max-w-none object-cover"
            style={{ objectPosition: origin, transform: zoom === 1 ? undefined : `scale(${zoom})`, transformOrigin: origin }}
          />
        </span>
      ) : (
        <ClayDuck shape={shape} colour={ink} eyes={eyeInk} state={state} size={size} animated={!reduced} />
      )}
    </span>
  );
}
