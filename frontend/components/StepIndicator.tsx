const STEPS = ["เลือกโซน", "เลือกที่นั่ง", "ยืนยันการจอง"];

export function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="flex items-center justify-center gap-2">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;

        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-medium transition ${
                active
                  ? "bg-brand-600 text-white"
                  : done
                    ? "bg-brand-50 text-brand-600"
                    : "bg-seat-off text-muted"
              }`}
            >
              {done ? "✓" : step}
            </span>
            <span className={`hidden text-sm sm:block ${active ? "text-heading" : "text-muted"}`}>
              {label}
            </span>
            {step < STEPS.length && <span className="h-px w-8 bg-line sm:w-12" />}
          </li>
        );
      })}
    </ol>
  );
}
