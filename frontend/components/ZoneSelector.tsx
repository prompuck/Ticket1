import type { Zone } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type Props = {
  zones: Zone[];
  selectedId?: string;
  onSelect: (zone: Zone) => void;
};

export function ZoneSelector({ zones, selectedId, onSelect }: Props) {
  return (
    <div className="space-y-3">
      {zones.map((zone) => {
        const soldOut = zone.availableSeats === 0;

        return (
          <button
            key={zone.id}
            type="button"
            disabled={soldOut}
            onClick={() => onSelect(zone)}
            className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
              selectedId === zone.id
                ? "border-brand-500 bg-brand-50"
                : "border-line bg-card hover:border-line-strong"
            } ${soldOut ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <span className="size-10 shrink-0 rounded-xl" style={{ backgroundColor: zone.color }} />

            <span className="min-w-0 flex-1">
              <span className="block font-medium">{zone.name}</span>
              <span className="block text-xs text-muted">
                {soldOut ? "เต็มแล้ว" : `ว่าง ${zone.availableSeats} / ${zone.totalSeats} ที่นั่ง`}
              </span>
            </span>

            <span className="shrink-0 text-right">
              <span className="block font-semibold text-brand-600">{formatPrice(zone.price)}</span>
              <span className="block text-xs text-muted">ต่อที่นั่ง</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
