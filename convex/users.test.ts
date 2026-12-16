import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import { createAuth } from "./auth";
import { createTestConvex, createTestUser } from "./test.setup";

describe("convex/users.ts i polityka rejestracji Better Auth", () => {
  it("users.me zwraca null bez sesji oraz dane użytkownika i profilu po zalogowaniu", async () => {
    const t = createTestConvex();
    expect(await t.query(api.users.me, {})).toBeNull();

    const student = await createTestUser(t, {
      name: "Anna Kowalska",
      email: "anna@student.pl",
      role: "student",
      faculty: "WMI",
      group: "Grupa 3",
    });

    const result = await student.asUser.query(api.users.me, {});
    expect(result).toMatchObject({
      user: {
        _id: student.userId,
        name: "Anna Kowalska",
        email: "anna@student.pl",
      },
      profile: {
        role: "student",
        faculty: "WMI",
        group: "Grupa 3",
      },
    });
  });

  it("users.listUsers jest dostępne wyłącznie dla admina i obsługuje filtr po roli", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacher = await createTestUser(t, {
      name: "Prowadzący",
      role: "teacher",
    });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    // Negatywne testy RBAC
    await expect(t.query(api.users.listUsers, {})).rejects.toThrow();
    await expect(student.asUser.query(api.users.listUsers, {})).rejects.toThrow();
    await expect(teacher.asUser.query(api.users.listUsers, {})).rejects.toThrow();

    // Pozytywne dla admina
    const all = await admin.asUser.query(api.users.listUsers, {});
    expect(all).toHaveLength(3);

    const onlyTeachers = await admin.asUser.query(api.users.listUsers, {
      role: "teacher",
    });
    expect(onlyTeachers).toHaveLength(1);
    expect(onlyTeachers[0]?.userId).toBe(teacher.userId);
  });

  it("users.updateUserRole zmienia role i chroni przed odebraniem uprawnień samemu sobie lub ostatniemu adminowi", async () => {
    const t = createTestConvex();
    const admin1 = await createTestUser(t, { name: "Admin 1", role: "admin" });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    // Student nie może podnieść sobie roli
    await expect(
      student.asUser.mutation(api.users.updateUserRole, {
        targetUserId: student.userId,
        role: "admin",
      }),
    ).rejects.toThrow();

    // Admin nie może odebrać sobie roli
    await expect(
      admin1.asUser.mutation(api.users.updateUserRole, {
        targetUserId: admin1.userId,
        role: "student",
      }),
    ).rejects.toThrow();

    // Nieistniejący użytkownik -> błąd NOT_FOUND
    await expect(
      admin1.asUser.mutation(api.users.updateUserRole, {
        targetUserId: "nieistniejacy-id",
        role: "teacher",
      }),
    ).rejects.toThrow();

    // Admin awansuje studenta na prowadzącego, a potem na drugiego admina
    await admin1.asUser.mutation(api.users.updateUserRole, {
      targetUserId: student.userId,
      role: "teacher",
    });
    expect(
      (await student.asUser.query(api.users.me, {}))?.profile?.role,
    ).toBe("teacher");

    await admin1.asUser.mutation(api.users.updateUserRole, {
      targetUserId: student.userId,
      role: "admin",
    });
    // Teraz jest 2 adminów, więc Admin 1 może zdegradować drugiego admina z powrotem do studenta
    await admin1.asUser.mutation(api.users.updateUserRole, {
      targetUserId: student.userId,
      role: "student",
    });
    expect(
      (await student.asUser.query(api.users.me, {}))?.profile?.role,
    ).toBe("student");
  });

  it("users.updateUserProfileByAdmin waliduje dane i wymaga roli admina", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    await expect(
      student.asUser.mutation(api.users.updateUserProfileByAdmin, {
        targetUserId: student.userId,
        faculty: "Inny wydział",
      }),
    ).rejects.toThrow();

    await expect(
      admin.asUser.mutation(api.users.updateUserProfileByAdmin, {
        targetUserId: student.userId,
        faculty: "   ",
      }),
    ).rejects.toThrow();

    await expect(
      admin.asUser.mutation(api.users.updateUserProfileByAdmin, {
        targetUserId: student.userId,
        faculty: "Wydział Informatyki",
        studyYear: 15,
      }),
    ).rejects.toThrow();

    await admin.asUser.mutation(api.users.updateUserProfileByAdmin, {
      targetUserId: student.userId,
      faculty: "Wydział Informatyki",
      group: "Grupa 5",
      studyYear: 4,
    });

    const updated = await student.asUser.query(api.users.me, {});
    expect(updated?.profile).toMatchObject({
      faculty: "Wydział Informatyki",
      group: "Grupa 5",
      studyYear: 4,
    });
  });

  it("createAuth domyślnie blokuje publiczną rejestrację i odblokowuje ją wyłącznie jawnie (allowSignUp)", async () => {
    const prevSiteUrl = process.env.SITE_URL;
    process.env.SITE_URL = "http://localhost:3000";
    try {
      const t = createTestConvex();
      await t.run(async (ctx) => {
        const publicAuth = createAuth(ctx);
        expect(publicAuth.options.emailAndPassword?.enabled).toBe(true);
        expect(publicAuth.options.emailAndPassword?.disableSignUp).toBe(true);

        const internalAuth = createAuth(ctx, { allowSignUp: true });
        expect(internalAuth.options.emailAndPassword?.disableSignUp).toBe(
          false,
        );
      });
    } finally {
      if (prevSiteUrl === undefined) delete process.env.SITE_URL;
      else process.env.SITE_URL = prevSiteUrl;
    }
  });
});
