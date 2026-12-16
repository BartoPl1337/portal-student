/// <reference types="vite/client" />
import betterAuthTest from "@convex-dev/better-auth/test";
import { convexTest } from "convex-test";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { UserRole } from "./lib/auth";
import schema from "./schema";

export const modules = import.meta.glob([
  "./**/*.{ts,js}",
  "!./**/*.test.ts",
  "!./**/*.d.ts",
  "!./test.setup.ts",
]);

export function createTestConvex() {
  const t = convexTest(schema, modules);
  betterAuthTest.register(t, "betterAuth");
  return t;
}

export type TestConvexInstance = ReturnType<typeof createTestConvex>;

let userCounter = 0;

export async function createTestUser(
  t: TestConvexInstance,
  options: {
    name?: string;
    email?: string;
    role?: UserRole;
    faculty?: string;
    group?: string;
    expiredSession?: boolean;
    skipProfile?: boolean;
  } = {},
) {
  userCounter += 1;
  const now = Date.now();
  const role = options.role ?? "student";
  const name = options.name ?? `Test User ${userCounter}`;
  const email = options.email ?? `test-user-${userCounter}@student.invalid`;

  const authUser = (await t.mutation(components.betterAuth.adapter.create, {
    input: {
      model: "user",
      data: {
        name,
        email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
    },
  })) as { _id: string };

  const userId = String(authUser._id);

  const authSession = (await t.mutation(components.betterAuth.adapter.create, {
    input: {
      model: "session",
      data: {
        userId,
        token: `token-${userCounter}-${now}`,
        expiresAt: options.expiredSession ? now - 60_000 : now + 3_600_000,
        createdAt: now,
        updatedAt: now,
      },
    },
  })) as { _id: string };

  const sessionId = String(authSession._id);

  let profileId: Id<"userProfiles"> | null = null;
  if (!options.skipProfile) {
    profileId = await t.run(async (ctx) => {
      return await ctx.db.insert("userProfiles", {
        userId,
        role,
        dateOfBirth: Date.UTC(2002, 4, 12),
        faculty: options.faculty ?? "Wydział Matematyki i Informatyki",
        group: options.group ?? "Grupa 2",
        studyYear: role === "student" ? 3 : undefined,
      });
    });
  }

  const asUser = t.withIdentity({
    subject: userId,
    sessionId,
    name,
    email,
  });

  return { userId, sessionId, profileId, name, email, role, asUser };
}
