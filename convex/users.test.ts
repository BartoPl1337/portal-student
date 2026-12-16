import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { createAuth, getAuthSecret } from "./auth";
import { createTestConvex, createTestUser } from "./test.setup";

const firstPage = { numItems: 50, cursor: null };

describe("convex/users.ts i polityka rejestracji Better Auth", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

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

  it("users.listUsers jest dostępne wyłącznie dla admina i obsługuje filtr po roli oraz paginację", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacher = await createTestUser(t, {
      name: "Prowadzący",
      role: "teacher",
    });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    // Negatywne testy RBAC
    await expect(
      t.query(api.users.listUsers, { paginationOpts: firstPage }),
    ).rejects.toThrow();
    await expect(
      student.asUser.query(api.users.listUsers, { paginationOpts: firstPage }),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.query(api.users.listUsers, { paginationOpts: firstPage }),
    ).rejects.toThrow();

    // Pozytywne dla admina
    const all = await admin.asUser.query(api.users.listUsers, {
      paginationOpts: firstPage,
    });
    expect(all.page).toHaveLength(3);

    const onlyTeachers = await admin.asUser.query(api.users.listUsers, {
      role: "teacher",
      paginationOpts: firstPage,
    });
    expect(onlyTeachers.page).toHaveLength(1);
    expect(onlyTeachers.page[0]?.userId).toBe(teacher.userId);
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

  it("createAccountByAdmin wymaga admina, nie tworzy fikcyjnych danych osobowych ani automatycznych zapisów na kursy", async () => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    vi.stubEnv("BETTER_AUTH_SECRET", crypto.randomUUID() + "XyZ987");
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacher = await createTestUser(t, { name: "Prowadzący", role: "teacher" });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Kurs zamknięty",
      description: "Opis",
    });

    const payload = {
      name: "Nowa Osoba",
      email: "nowa.osoba@uczelnia.invalid",
      password: crypto.randomUUID(),
      role: "student" as const,
    };

    await expect(
      student.asUser.mutation(api.users.createAccountByAdmin, payload),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.mutation(api.users.createAccountByAdmin, payload),
    ).rejects.toThrow();
    await expect(
      admin.asUser.mutation(api.users.createAccountByAdmin, {
        ...payload,
        password: "short",
      }),
    ).rejects.toThrow();

    const created = await admin.asUser.mutation(
      api.users.createAccountByAdmin,
      payload,
    );
    expect(created.role).toBe("student");

    // Duplikat e-maila jest odrzucany
    await expect(
      admin.asUser.mutation(api.users.createAccountByAdmin, payload),
    ).rejects.toThrow();

    // Brak fikcyjnej daty urodzenia, grupy i roku studiów oraz 0 zapisów na kursy
    await t.run(async (ctx) => {
      const profile = await ctx.db
        .query("userProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", created.userId))
        .unique();
      expect(profile).not.toBeNull();
      expect(profile?.dateOfBirth).toBeUndefined();
      expect(profile?.group).toBeUndefined();
      expect(profile?.studyYear).toBeUndefined();

      const enrollments = await ctx.db
        .query("courseParticipants")
        .withIndex("by_userId", (q) => q.eq("userId", created.userId))
        .take(10);
      expect(enrollments).toHaveLength(0);
    });
  });

  it("findUsersWithoutProfile wykrywa konta pozbawione wiersza userProfiles", async () => {
    const t = createTestConvex();
    await createTestUser(t, { name: "Pełny", role: "student" });
    const missing = await createTestUser(t, {
      name: "Niekompletny",
      email: "brak-profilu@uczelnia.invalid",
      skipProfile: true,
    });

    const audit = await t.query(internal.users.findUsersWithoutProfile, {});
    expect(audit.missing).toEqual([
      {
        userId: missing.userId,
        email: "brak-profilu@uczelnia.invalid",
        name: "Niekompletny",
      },
    ]);
  });

  it("createAuth wymaga silnego BETTER_AUTH_SECRET, konfiguruje rate limit w bazie i blokuje publiczną rejestrację", async () => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    expect(() => getAuthSecret()).toThrow();

    vi.stubEnv("BETTER_AUTH_SECRET", "za-krotki-sekret");
    expect(() => getAuthSecret()).toThrow();

    vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(48));
    expect(() => getAuthSecret()).toThrow();

    vi.stubEnv("BETTER_AUTH_SECRET", "better-auth-secret-12345678901234567890");
    expect(() => getAuthSecret()).toThrow();

    const strongSecret = crypto.randomUUID() + "-StrongEntropy#2026";
    vi.stubEnv("BETTER_AUTH_SECRET", strongSecret);
    expect(getAuthSecret()).toBe(strongSecret);

    const t = createTestConvex();
    await t.run(async (ctx) => {
      const publicAuth = createAuth(ctx);
      expect(publicAuth.options.emailAndPassword?.enabled).toBe(true);
      expect(publicAuth.options.emailAndPassword?.disableSignUp).toBe(true);
      expect(publicAuth.options.rateLimit?.enabled).toBe(true);
      expect(publicAuth.options.rateLimit?.storage).toBe("database");

      const internalAuth = createAuth(ctx, { allowSignUp: true });
      expect(internalAuth.options.emailAndPassword?.disableSignUp).toBe(false);
    });
  });
});
