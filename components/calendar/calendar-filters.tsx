import { categories } from "./calendar-layout";

export function CalendarFilters({
  hidden,
  hide,
}: {
  hidden: string[];
  hide: (value: string[]) => void;
}) {
  return (
    <div className="mb-3 flex flex-wrap gap-3 rounded-xl bg-hover p-3 text-[13px]">
      {categories.map(({ name, color }) => (
        <label key={name} className="flex items-center gap-2">
          <input
            type="checkbox"
            style={{ accentColor: color }}
            checked={!hidden.includes(name)}
            onChange={(e) =>
              hide(
                e.target.checked
                  ? hidden.filter((x) => x !== name)
                  : [...hidden, name],
              )
            }
          />
          {name}
        </label>
      ))}
    </div>
  );
}
