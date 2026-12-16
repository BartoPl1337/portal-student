import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { createTestConvex, createTestUser } from "../test.setup";
import { requireOwner } from "./auth";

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

  it("obsługuje zalogowanego użytkownika bez wiersza w userProfiles i pozwala go uzupełnić przez ensureProfile", async () => {
    const t = createTestConvex();
    const userWithoutProfile = await createTestUser(t, {
      name: "Bez Profilu",
      skipProfile: true,
    });

    const usersMe = await userWithoutProfile.asUser.query(api.users.me, {});
    expect(usersMe).not.toBeNull();
    expect(usersMe?.user._id).toBe(userWithoutProfile.userId);
    expect(usersMe?.profile).toBeNull();

    const profilesMeBefore = await userWithoutProfile.asUser.query(
      api.profiles.me,
      {},
    );
    expect(profilesMeBefore?.hasProfile).toBe(false);
    expect(profilesMeBefore?.role).toBe("student");

    // Domyślnie bez profilu użytkownik nie ma uprawnień admina ani prowadzącego
    await expect(
      userWithoutProfile.asUser.query(api.users.listUsers, {}),
    ).rejects.toThrow();

    await userWithoutProfile.asUser.mutation(api.profiles.ensureProfile, {});
    const profilesMeAfter = await userWithoutProfile.asUser.query(
      api.profiles.me,
      {},
    );
    expect(profilesMeAfter?.hasProfile).toBe(true);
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
      expiredAdmin.asUser.query(api.users.listUsers, {}),
    ).rejects.toThrow();
  });
});
