type Props = {
  title: string;
  description?: string;
  onRetry?: () => void;
};

export function Loading({ label = "กำลังโหลด..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-body">
      <span className="size-4 animate-spin rounded-full border-2 border-line border-t-brand-500" />
      {label}
    </div>
  );
}

export function ErrorState({ title, description, onRetry }: Props) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <p className="font-medium text-red-700">{title}</p>
      {description && <p className="mt-1 text-sm text-body">{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg border border-line-strong bg-page px-4 py-2 text-sm transition hover:bg-card"
        >
          ลองใหม่อีกครั้ง
        </button>
      )}
    </div>
  );
}
