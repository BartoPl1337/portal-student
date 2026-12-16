export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) return "?";
  return parts
    .map((part) => Array.from(part)[0] ?? "")
    .join("")
    .toLocaleUpperCase("pl-PL");
}
