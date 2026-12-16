import { describe, expect, it } from "vitest";
import {
  customWall,
  defaultPreferences,
  parsePreferences,
  parsePreferencesCookie,
  serializePreferencesCookie,
} from "./preferences";

describe("parsePreferences", () => {
  it("zwraca wartości domyślne dla null, pustego stringa lub uszkodzonego JSON-a", () => {
    expect(parsePreferences(null)).toEqual(defaultPreferences);
    expect(parsePreferences("")).toEqual(defaultPreferences);
    expect(parsePreferences("{niepoprawny-json")).toEqual(defaultPreferences);
  });

  it("odczytuje poprawne preferencje wraz z flagą light i własną tapetą JPEG", () => {
    const valid = {
      light: true,
      wide: true,
      color: 2,
      wall: customWall,
      opacity: 80,
      photo: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    };
    expect(parsePreferences(JSON.stringify(valid))).toEqual(valid);
  });

  it("ustawia light=false dla starszych zapisów bez pola light", () => {
    const legacy = {
      wide: true,
      color: 0,
      wall: 1,
      opacity: 45,
      photo: "",
    };
    expect(parsePreferences(JSON.stringify(legacy))).toEqual({
      ...legacy,
      light: false,
    });
  });

  it("odrzuca wartości poza zakresem (opacity, color, wall) i zwraca defaults", () => {
    const base = { wide: false, color: 1, wall: 0, opacity: 65, photo: "" };
    expect(parsePreferences(JSON.stringify({ ...base, opacity: 44 }))).toEqual(
      defaultPreferences,
    );
    expect(parsePreferences(JSON.stringify({ ...base, opacity: 96 }))).toEqual(
      defaultPreferences,
    );
    expect(parsePreferences(JSON.stringify({ ...base, color: 99 }))).toEqual(
      defaultPreferences,
    );
    expect(parsePreferences(JSON.stringify({ ...base, wall: -1 }))).toEqual(
      defaultPreferences,
    );
    expect(parsePreferences(JSON.stringify({ ...base, color: 1.5 }))).toEqual(
      defaultPreferences,
    );
  });

  it("odrzuca własną tapetę bez poprawnego data:image/jpeg oraz potencjalne wstrzyknięcia CSS", () => {
    const base = { wide: false, color: 1, wall: customWall, opacity: 65 };
    expect(parsePreferences(JSON.stringify({ ...base, photo: "" }))).toEqual(
      defaultPreferences,
    );
    expect(
      parsePreferences(
        JSON.stringify({
          ...base,
          photo: 'data:image/svg+xml;base64,PHN2Zz4=' ,
        }),
      ),
    ).toEqual(defaultPreferences);
    expect(
      parsePreferences(
        JSON.stringify({
          ...base,
          wall: 0,
          photo: '"); background: url(https://evil.example/x); ("',
        }),
      ),
    ).toEqual(defaultPreferences);
  });

  it("serializuje i odczytuje lekkie ciasteczko SSR bez zapisywania zdjęcia base64", () => {
    const encoded = serializePreferencesCookie({
      light: true,
      wide: true,
      color: 3,
      wall: customWall,
      opacity: 75,
      photo: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });
    const decoded = parsePreferencesCookie(encoded);
    expect(decoded).toEqual({
      light: true,
      wide: true,
      color: 3,
      wall: defaultPreferences.wall,
      opacity: 75,
      photo: "",
    });
    expect(parsePreferencesCookie("%E0%A4%A")).toEqual(defaultPreferences);
  });
});
