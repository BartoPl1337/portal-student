// Dodawanie usera do bazy danych (POZNIEJ PLIK BEDZIE USUNIETY)
// Przyklad (wpisujemy w konsoli):   npx convex run admin:createUser '{"email":"test@student.pl","password":"haslo123","name":"Jan Kowalski","role":"student","dateOfBirth":"2003-05-14","faculty":"Wydział Matematyki i Informatyki"}'
import { createAuth } from "./auth";
import { internalMutation } from "./_generated/server";
import schema from "./schema";
import { ConvexError, v } from "convex/values";

export const createUser = internalMutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    role: schema.tables.userProfiles.validator.fields.role,
    dateOfBirth: v.string(), // RRRR-MM-DD
    faculty: v.string(),
  },
  returns: v.null(),
  handler: async (
    ctx,
    { email, password, name, role, dateOfBirth, faculty },
  ) => {
    const birth = new Date(`${dateOfBirth}T12:00:00Z`);
    if (
      Number.isNaN(birth.getTime()) ||
      birth.toISOString().slice(0, 10) !== dateOfBirth
    )
      throw new ConvexError("Podaj datę urodzenia w formacie RRRR-MM-DD.");

    const auth = createAuth(ctx, { allowSignUp: true });
    const { user } = await auth.api.signUpEmail({
      body: { email, password, name },
    });
    // Without a profile every portal query rejects the user.
    await ctx.db.insert("userProfiles", {
      userId: user.id,
      role,
      dateOfBirth: birth.getTime(),
      faculty,
    });
    return null;
  },
});
