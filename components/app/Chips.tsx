"use client";

/** Toggle chips (reminder days, channels): dark when on, with a tick. */
export function Chips<T extends string | number>({ options, value, onChange, single = false, label }: {
  options: { v: T; label: string }[]; value: T[]; onChange: (v: T[]) => void; single?: boolean; label: string;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o.v);
        return (
          <button key={String(o.v)} type="button" aria-pressed={on} className={`chip ${on ? "on" : ""}`}
            onClick={() => onChange(single ? [o.v] : on ? value.filter((x) => x !== o.v) : [...value, o.v])}>
            {on && !single ? "✓ " : ""}{o.label}
          </button>
        );
      })}
    </div>
  );
}

export const DAY_OPTIONS = [
  { v: 30, label: "30 days" }, { v: 10, label: "10 days" }, { v: 5, label: "5 days" }, { v: 1, label: "1 day" }, { v: 0, label: "On the day" },
];
