import type { OAuthProvider } from "../../shared/account-api";

/** DuckBot's own sign-in screens offer Google only (Continue with Apple was removed); the account contract still knows
 * other providers, so every place that lists buttons or filters the service's answer narrows through here. */
export const OFFERED_PROVIDERS = ["google"] as const;
export type OfferedProvider = (typeof OFFERED_PROVIDERS)[number];

/** The offered providers that are switched on, in the order they show. */
export function offeredOnly(enabled: readonly OAuthProvider[]): OfferedProvider[] {
  return OFFERED_PROVIDERS.filter((provider) => enabled.includes(provider));
}
