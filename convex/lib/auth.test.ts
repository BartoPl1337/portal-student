import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { createTestConvex, createTestUser } from "../test.setup";
import { requireOwner } from "./auth";

const firstPage = { numItems: 20, cursor: null };

describe("convex/lib/auth.ts – helpery autoryzacji", () => {
  it("requireOwner przepuszcza właściciela i admina (gdy allowAdmin=true), a blokuje pozostałych", () => {
    const doc = { _id: "doc-1", userId: "owner-1", title: "Notatka" };

    expect(requireOwner(doc, "owner-1", "userId", "student")).toBe(doc);
    expect(requireOwner(doc, "admin-1", "userId", "admin", true)).toBe(doc);

    expect(() => requireOwner(null, "owner-1", "userId", "student")).toThrow();
    expect(() =>
      requireOwner(doc, "other-user", "userId", "student"),
    ).toThrow();
    expect(() =>
      requireOwner(doc, "admin-1", "userId", "admin", false),
    ).toThrow();
  });

  it("odrzuca konto bez wiersza userProfiles ze wszystkich chronionych funkcji i nie nadaje domyślnej roli studenta", async () => {
    const t = createTestConvex();
    const userWithoutProfile = await createTestUser(t, {
      name: "Bez Profilu",
      skipProfile: true,
    });

    const usersMe = await userWithoutProfile.asUser.query(api.users.me, {});
    expect(usersMe).not.toBeNull();
    expect(usersMe?.user._id).toBe(userWithoutProfile.userId);
    expect(usersMe?.profile).toBeNull();

    const profilesMe = await userWithoutProfile.asUser.query(
      api.profiles.me,
      {},
    );
    expect(profilesMe?.hasProfile).toBe(false);
    expect(profilesMe?.role).toBeNull();
    expect(profilesMe?.faculty).toBeNull();
    expect(profilesMe?.group).toBeNull();
    expect(profilesMe?.studyYear).toBeNull();

    // Chronione zapytania i mutacje odrzucają użytkownika bez profilu (PROFILE_NOT_FOUND)
    await expect(
      userWithoutProfile.asUser.query(api.users.listUsers, {
        paginationOpts: firstPage,
      }),
    ).rejects.toThrow();
    await expect(
      userWithoutProfile.asUser.query(api.courses.listMyCourses, {}),
    ).rejects.toThrow();
    await expect(
      userWithoutProfile.asUser.query(api.tasks.listMine, {
        paginationOpts: firstPage,
      }),
    ).rejects.toThrow();
    await expect(
      userWithoutProfile.asUser.query(api.messages.listConversations, {
        paginationOpts: firstPage,
      }),
    ).rejects.toThrow();
    await expect(
      userWithoutProfile.asUser.query(api.forum.listThreads, {
        paginationOpts: firstPage,
      }),
    ).rejects.toThrow();
    await expect(
      userWithoutProfile.asUser.mutation(api.profiles.updateProfile, {
        faculty: "WMI",
      }),
    ).rejects.toThrow();
  });

  it("odrzuca wygasłą sesję w users.me i funkcjach wymagających uwierzytelnienia", async () => {
    const t = createTestConvex();
    const expiredAdmin = await createTestUser(t, {
      name: "Wygasły Admin",
      role: "admin",
      expiredSession: true,
    });

    expect(await expiredAdmin.asUser.query(api.users.me, {})).toBeNull();
    await expect(
      expiredAdmin.asUser.query(api.users.listUsers, {
        paginationOpts: firstPage,
      }),
    ).rejects.toThrow();
  });
});
