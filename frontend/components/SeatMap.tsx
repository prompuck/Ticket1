import type { Seat } from "@/lib/api";

type Props = {
  seats: Seat[];
  selectedIds: string[];
  color: string;
  maxSeats: number;
  onToggle: (seat: Seat) => void;
};

/** จัดที่นั่งเป็นแถวตาม rowLabel */
function groupByRow(seats: Seat[]) {
  const rows = new Map<string, Seat[]>();
  for (const seat of seats) {
    const row = rows.get(seat.rowLabel) ?? [];
    row.push(seat);
    rows.set(seat.rowLabel, row);
  }
  return [...rows.entries()];
}

export function SeatMap({ seats, selectedIds, color, maxSeats, onToggle }: Props) {
  const rows = groupByRow(seats);
  const reachedLimit = selectedIds.length >= maxSeats;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-dashed border-line-strong py-2 text-center text-xs tracking-[0.3em] text-muted">
        STAGE
      </div>

      <div className="scrollbar-hidden -mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <div className="mx-auto w-max space-y-1.5">
          {rows.map(([rowLabel, rowSeats]) => (
            <div key={rowLabel} className="flex items-center gap-2">
              <span className="w-4 text-center text-[11px] text-muted">{rowLabel}</span>

              <div className="flex gap-1.5">
                {rowSeats.map((seat) => {
                  const selected = selectedIds.includes(seat.id);
                  const disabled = seat.booked || (reachedLimit && !selected);

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onToggle(seat)}
                      aria-label={`ที่นั่ง ${rowLabel}${seat.seatNumber}`}
                      aria-pressed={selected}
                      title={`${rowLabel}${seat.seatNumber}`}
                      className={`size-7 rounded-md text-[10px] transition ${
                        seat.booked
                          ? "cursor-not-allowed bg-seat-off text-line-strong"
                          : selected
                            ? "font-semibold text-heading"
                            : "bg-seat text-body hover:bg-line-strong"
                      } ${disabled && !seat.booked ? "cursor-not-allowed opacity-45" : ""}`}
                      style={selected ? { backgroundColor: color } : undefined}
                    >
                      {seat.seatNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4 text-xs text-body">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-seat" /> ว่าง
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded" style={{ backgroundColor: color }} /> ที่เลือก
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-seat-off ring-1 ring-line" /> จองแล้ว
        </span>
      </div>
    </div>
  );
}
