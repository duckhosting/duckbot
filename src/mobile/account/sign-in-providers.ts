import type { OAuthProvider } from "../../../shared/account-api";
import { OFFERED_PROVIDERS, offeredOnly } from "@/lib/offered-providers";

const KEY = "dusk.mobile.signInProviders";

/** The offered providers the account service last said were on; Google before it has ever answered on this phone. */
export function knownProviders(): readonly OAuthProvider[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(value)) return offeredOnly(OFFERED_PROVIDERS.filter((provider) => value.includes(provider)));
  } catch { /* storage off or unreadable */ }
  return [...OFFERED_PROVIDERS];
}

export function keepProviders(enabled: readonly OAuthProvider[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(enabled)); } catch { /* storage full or off */ }
}
