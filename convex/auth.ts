import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import authConfig from "./auth.config";

function getSiteUrl(): string {
  const siteUrl = process.env.SITE_URL;
  if (!siteUrl) {
    throw new Error(
      "Brak zmiennej środowiskowej SITE_URL w konfiguracji Convex.",
    );
  }
  return siteUrl;
}

// The component client has methods needed for integrating Convex with Better Auth,
// as well as helper methods for general use.
export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (
  ctx: GenericCtx<DataModel>,
  options?: { allowSignUp?: boolean },
) => {
  return betterAuth({
    baseURL: getSiteUrl(),
    advanced: { disableOriginCheck: false, disableCSRFCheck: false },
    database: authComponent.adapter(ctx),
    // Publiczna rejestracja przez HTTP jest domyślnie wyłączona — konta zakładają
    // administratorzy przez wewnętrzne mutacje (allowSignUp: true).
    emailAndPassword: {
      enabled: true,
      disableSignUp: !options?.allowSignUp,
      requireEmailVerification: false,
    },
    plugins: [
      // The Convex plugin is required for Convex compatibility
      convex({ authConfig }),
    ],
  });
};

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return (await authComponent.safeGetAuthUser(ctx)) ?? null;
  },
});
