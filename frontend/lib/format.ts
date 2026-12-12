const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const fullDate = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

const shortDate = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

export const formatPrice = (value: number) => baht.format(value);
export const formatDateTime = (iso: string) => fullDate.format(new Date(iso));
export const formatDate = (iso: string) => shortDate.format(new Date(iso));

export const seatLabel = (rowLabel: string, seatNumber: number) => `${rowLabel}${seatNumber}`;
