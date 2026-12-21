import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { MausAvatar } from "@/components/Avatar";
import { BodyRing } from "@/components/mascot-view";
import { WorkingDots } from "@/components/WorkingIndicator";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { PICKER_COLORS, colorSwatch, type MausColor } from "@/lib/mascot";
import { imageAttachmentFromFile } from "@/lib/composer-attachments";
import { friendlyError } from "@/lib/plain-error";
import { useStore } from "@/state/store";
import { DUCK_BODY_IDS, DUCK_BODY_NAMES, type DuckBodyId } from "../../../shared/duck-bodies";
import { DEFAULT_BOT_BODY } from "../../../shared/bot-body";
import { botAvatarUrlFromStoredPath } from "../../../shared/bot-avatar";
import { surpriseBotName } from "../../../shared/bot-name-ideas";
import { ImagePlus, Loader2, Sparkles } from "../../icons";
import { Sheet } from "../Sheet";
import { haptic } from "../haptics";
import type { SheetPageProps } from "./registry";

const BODIES = DUCK_BODY_IDS;
const COLORS = PICKER_COLORS;

function moveRadio(event: KeyboardEvent<HTMLDivElement>) {
  const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
  if (!step && event.key !== "Home" && event.key !== "End") return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[role='radio']"));
  const current = buttons.indexOf(event.target as HTMLButtonElement);
  if (current < 0) return;
  event.preventDefault();
  const index = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + step + buttons.length) % buttons.length;
  buttons[index]?.focus();
  buttons[index]?.click();
}

export function CreateBotSheet({ open, onClose, onOpenChat }: SheetPageProps<"create">) {
  const { state, dispatch } = useStore();
  const [name, setName] = useState("");
  const [body, setBody] = useState<DuckBodyId>(DEFAULT_BOT_BODY as DuckBodyId);
  const [color, setColor] = useState<MausColor>("blue");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const avatarFile = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const nameId = useId();
  const pending = state.botCreationPending === true;
  useEffect(() => { if (open) { setName(""); setError(false); setAvatarUrl(null); setUploadError(null); } }, [open]);
  const surprise = () => { haptic("pick"); setName(surpriseBotName(state.bots.map((bot) => bot.name), name)); };
  const uploadOwn = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const stored = await imageAttachmentFromFile(file);
      const url = stored ? botAvatarUrlFromStoredPath(stored.path) : null;
      if (!url) throw new Error("The uploaded image could not be used as an avatar");
      setAvatarUrl(url);
      haptic("success");
    } catch (cause) {
      setUploadError(friendlyError(cause));
      haptic("error");
    } finally {
      setUploading(false);
      if (avatarFile.current) avatarFile.current.value = "";
    }
  };
  const create = () => {
    if (!name.trim() || pending) return;
    setError(false);
    dispatch({
      type: "newBot",
      look: { name: name.trim(), color, mascotBody: body, ...(avatarUrl ? { avatarUrl, avatarCrop: "circle" as const } : {}) },
      preserveSelection: true,
      onCreated: (bot) => { haptic("success"); onClose(); onOpenChat(bot.id); },
      onError: () => { setError(true); haptic("error"); },
    });
  };
  return (
    <Sheet open={open} onClose={onClose} title={t("mobile.create.title")} full bodyClassName="flex flex-col">
      <form onSubmit={(event) => { event.preventDefault(); create(); }} className="flex flex-1 flex-col gap-4 px-4 pt-1">
        <div className="self-center">
          {avatarUrl
            ? <span className="block size-[88px] overflow-hidden rounded-full bg-ink/[0.06] shadow-[0_10px_28px_-14px_rgb(0_0_0/0.5)] ring-[3px] ring-(--color-duck)/45" data-create-bot-upload-preview=""><img src={avatarUrl} alt="" className="size-full object-cover" /></span>
            : <MausAvatar bodyId={body} color={color} size={88} animated={false} label={t("mobile.create.preview")} />}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 px-4">
            <label htmlFor={nameId} className="text-[14px] font-medium text-ink-secondary">{t("mobile.create.name")}</label>
            <button
              type="button"
              data-create-bot-surprise=""
              onClick={surprise}
              className="mobile-press inline-flex min-h-8 items-center gap-1.5 rounded-full bg-(--color-duck)/14 px-3 text-[13px] font-semibold text-ink"
            >
              <Sparkles size={14} aria-hidden className="text-(--color-duck-ink-on-light)" />
              {t("newBot.surpriseMe")}
            </button>
          </div>
          <input id={nameId} name="botName" value={name} maxLength={80} autoComplete="off" enterKeyHint="done" onChange={(event) => setName(event.target.value)} placeholder={t("mobile.create.placeholder")} className="h-12 w-full rounded-[16px] border-0 bg-menu px-4 text-[17px] font-medium text-ink outline-none placeholder:text-ink-tertiary focus-visible:ring-2 focus-visible:ring-ink/30" />
        </div>
        {!avatarUrl && (
          <>
            <p id={`${nameId}-look`} className="-mb-2.5 px-4 text-[14px] font-medium text-ink-secondary">{t("mobile.create.look")}</p>
            <div className="flex flex-col gap-2 rounded-[16px] bg-menu px-2 py-3">
              <div role="radiogroup" aria-label={t("mobile.create.body")} onKeyDown={moveRadio} className="grid grid-cols-5 justify-items-center gap-y-2">
                {BODIES.map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={id === body} aria-label={DUCK_BODY_NAMES[id]} tabIndex={id === body ? 0 : -1} onClick={() => { if (id !== body) { setBody(id); haptic("pick"); } }} className="mobile-press flex size-11 items-center justify-center rounded-full">
                    <span className="relative flex size-10 items-center justify-center">
                      <MausAvatar bodyId={id} color={color} size={40} animated={false} label="" />
                      {id === body && <BodyRing body={id} size={40} corners={false} className="pointer-events-none absolute inset-0 text-ink opacity-24" />}
                    </span>
                  </button>
                ))}
              </div>
              <div role="radiogroup" aria-label={t("mobile.create.colour")} onKeyDown={moveRadio} className="grid grid-cols-5 justify-items-center">
                {COLORS.map((value) => (
                  <button key={value} type="button" role="radio" aria-label={t(`mobile.create.colour.${value}`)} aria-checked={value === color} tabIndex={value === color ? 0 : -1} onClick={() => { if (value !== color) { setColor(value); haptic("pick"); } }} className="mobile-press flex size-11 items-center justify-center rounded-full">
                    <span className={cn("size-[30px] rounded-full", value === color && "ring-2 ring-ink ring-offset-[3px] ring-offset-(--color-menu)")} style={{ background: colorSwatch(value) }} />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        <div className="flex items-center justify-center gap-2">
          <input
            ref={avatarFile}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="sr-only"
            onChange={(event) => void uploadOwn(event.target.files?.[0])}
          />
          <button
            type="button"
            data-create-bot-upload=""
            disabled={uploading || pending}
            onClick={() => avatarFile.current?.click()}
            className="mobile-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink/[0.06] px-4 text-[14px] font-semibold text-ink disabled:opacity-50"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <ImagePlus size={15} aria-hidden />}
            {t("createBot.uploadOwn")}
          </button>
          {avatarUrl && (
            <button
              type="button"
              data-create-bot-remove-upload=""
              disabled={uploading || pending}
              onClick={() => setAvatarUrl(null)}
              className="mobile-press min-h-10 rounded-full px-4 text-[14px] font-semibold text-ink-secondary"
            >
              {t("createBot.removeUpload")}
            </button>
          )}
        </div>
        {uploadError && <p role="alert" className="px-4 text-center text-[14px] text-danger">{uploadError}</p>}
        <div className="mt-auto pt-2">
          <button type="submit" disabled={!name.trim() || pending} aria-busy={pending} aria-describedby={!name.trim() ? `${nameId}-hint` : undefined} className="mobile-press flex h-12 w-full items-center justify-center rounded-full text-[16px] font-semibold" style={{ background: "var(--duck-gradient)", color: "var(--color-duck-ink)" }}>
            {pending ? <><WorkingDots size={4} /><span className="sr-only">{t("mobile.create.creating")}</span></> : t("mobile.create.submit")}
          </button>
          {!name.trim() && !pending && <p id={`${nameId}-hint`} className="mt-2 text-center text-[14px] font-medium text-ink-secondary">{t("mobile.create.needsName")}</p>}
          {error && <p role="alert" className="mt-3 text-center text-[15px] text-danger">{t("mobile.create.error")}</p>}
        </div>
      </form>
    </Sheet>
  );
}
