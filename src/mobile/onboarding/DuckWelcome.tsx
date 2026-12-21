import { motion, useReducedMotion } from "motion/react";
import badge from "@/assets/duckbot-badge.png";
import { t } from "@/lib/i18n";
import { spring } from "../motion";
import "./onboarding.css";

/** DuckBot's welcome mark: the D + Duck badge inside a warm halo, with the DuckBot wordmark and its DuckHost
 * signature. Replaces the old three-mascot art on the phone's first screen. */
export function DuckWelcome() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      data-duck-welcome=""
      className="flex flex-col items-center"
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...spring.settle, opacity: { duration: 0.24 } }}
    >
      <div className="duck-welcome-halo relative flex items-center justify-center">
        <span aria-hidden="true" className="duck-welcome-ring absolute inset-0 rounded-[30%]" />
        <span className="dusk-float relative block" style={{ animationDuration: "6.2s" }}>
          <img src={badge} alt="" draggable={false} className="duck-welcome-badge pointer-events-none select-none" width={112} height={112} />
        </span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <span className="text-[24px] font-semibold leading-7 tracking-[-0.02em] text-ink">DuckBot</span>
        <span className="duck-brand-chip">{t("mobile.entry.brandTagline")}</span>
      </div>
    </motion.div>
  );
}
