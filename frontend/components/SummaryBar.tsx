import { formatPrice } from "@/lib/format";

type Props = {
  seatLabels: string[];
  total: number;
  actionLabel: string;
  disabled?: boolean;
  submitting?: boolean;
  formId?: string;
  onAction?: () => void;
};

export function SummaryBar({
  seatLabels,
  total,
  actionLabel,
  disabled,
  submitting,
  formId,
  onAction,
}: Props) {
  return (
    <div className="sticky bottom-0 -mx-4 border-t border-line bg-page/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">
            {seatLabels.length > 0 ? `ที่นั่ง ${seatLabels.join(", ")}` : "ยังไม่ได้เลือกที่นั่ง"}
          </p>
          <p className="text-lg font-semibold">{formatPrice(total)}</p>
        </div>

        <button
          type={formId ? "submit" : "button"}
          form={formId}
          onClick={onAction}
          disabled={disabled || submitting}
          className="shrink-0 rounded-xl bg-brand-600 px-6 py-3 font-medium text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-seat disabled:text-muted"
        >
          {submitting ? "กำลังทำรายการ..." : actionLabel}
        </button>
      </div>
    </div>
  );
}
