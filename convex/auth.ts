import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import authConfig from "./auth.config";

const MIN_AUTH_SECRET_LENGTH = 32;
const MIN_SECRET_DISTINCT_CHARS = 8;
const FORBIDDEN_SECRET_PATTERNS = [
  "better-auth-secret",
  "changeme",
  "replace-me",
  "replace_me",
  "your-secret",
  "your_secret",
  "example-secret",
  "placeholder",
  "default-secret",
] as const;

export function getSiteUrl(): string {
  const siteUrl = process.env.SITE_URL?.trim();
  if (!siteUrl) {
    throw new Error(
      "Brak zmiennej środowiskowej SITE_URL w konfiguracji Convex.",
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(siteUrl);
  } catch {
    throw new Error(
      "Nieprawidłowa wartość zmiennej środowiskowej SITE_URL w konfiguracji Convex.",
    );
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      "Zmienna SITE_URL w konfiguracji Convex musi używać protokołu http lub https.",
    );
  }
  return parsed.origin;
}

export function getAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || secret.length < MIN_AUTH_SECRET_LENGTH) {
    throw new Error(
      "Zmienna środowiskowa BETTER_AUTH_SECRET w konfiguracji Convex musi mieć co najmniej 32 znaki.",
    );
  }
  const lower = secret.toLowerCase();
  if (
    FORBIDDEN_SECRET_PATTERNS.some((pattern) => lower.includes(pattern)) ||
    new Set(secret).size < MIN_SECRET_DISTINCT_CHARS
  ) {
    throw new Error(
      "Zmienna środowiskowa BETTER_AUTH_SECRET jest zbyt słaba lub zawiera wartość przykładową.",
    );
  }
  return secret;
}

// The component client has methods needed for integrating Convex with Better Auth,
// as well as helper methods for general use.
export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (
  ctx: GenericCtx<DataModel>,
  options?: { allowSignUp?: boolean },
) => {
  return betterAuth({
    secret: getAuthSecret(),
    baseURL: getSiteUrl(),
    advanced: {
      disableOriginCheck: false,
      disableCSRFCheck: false,
      ipAddress: {
        ipAddressHeaders: [
          "cf-connecting-ip",
          "x-vercel-forwarded-for",
          "x-real-ip",
          "x-forwarded-for",
        ],
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": {
          window: 60,
          max: 5,
        },
        "/sign-up/email": {
          window: 60,
          max: 5,
        },
      },
    },
    database: authComponent.adapter(ctx),
    // Publiczna rejestracja przez HTTP jest domyślnie wyłączona — konta zakładają
    // administratorzy przez dedykowane mutacje (allowSignUp: true).
    emailAndPassword: {
      enabled: true,
      disableSignUp: !options?.allowSignUp,
      autoSignIn: !options?.allowSignUp,
      requireEmailVerification: false,
    },
    plugins: [
      // The Convex plugin is required for Convex compatibility
      convex({ authConfig }),
    ],
  });
};

const currentUserValidator = v.object({
  _id: v.string(),
  name: v.string(),
  email: v.string(),
  image: v.union(v.string(), v.null()),
});

export const getCurrentUser = query({
  args: {},
  returns: v.union(v.null(), currentUserValidator),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    return {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      image: user.image ?? null,
    };
  },
});
