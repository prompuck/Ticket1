"use client";

import Link from "next/link";
import { useCallback } from "react";

import { ErrorState, Loading } from "@/components/StateMessage";
import { api } from "@/lib/api";
import { formatDateTime, formatPrice, seatLabel } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

export function BookingResult({ code }: { code: string }) {
  const loadBooking = useCallback(() => api.getBooking(code), [code]);
  const { data: booking, error, loading, reload } = useAsync(loadBooking);

  if (loading) return <Loading label="กำลังโหลดรายการจอง..." />;
  if (error || !booking) {
    return <ErrorState title="ไม่พบรายการจอง" description={error ?? undefined} onRetry={reload} />;
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div className="text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-600">
          ✓
        </div>
        <h1 className="mt-3 text-2xl font-semibold">จองตั๋วสำเร็จ</h1>
        <p className="mt-1 text-sm text-body">เราได้ส่งรายละเอียดไปที่ {booking.customerEmail}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <div className="border-b border-dashed border-line p-5 text-center">
          <p className="text-xs text-muted">รหัสการจอง</p>
          <p className="font-mono text-2xl font-semibold tracking-widest text-brand-600">
            {booking.bookingCode}
          </p>
        </div>

        <dl className="space-y-3 p-5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">คอนเสิร์ต</dt>
            <dd className="text-right">{booking.event.title}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">ศิลปิน</dt>
            <dd className="text-right">{booking.event.artist}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">สถานที่</dt>
            <dd className="text-right">{booking.event.venue}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">วันและเวลา</dt>
            <dd className="text-right">{formatDateTime(booking.event.showAt)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">ผู้จอง</dt>
            <dd className="text-right">
              <span className="block">{booking.customerName}</span>
              <span className="block text-body">{booking.customerPhone}</span>
            </dd>
          </div>

          <div className="space-y-2 border-t border-line pt-3">
            <dt className="text-muted">ที่นั่ง ({booking.seats.length} ใบ)</dt>
            <dd className="space-y-1">
              {booking.seats.map((seat) => (
                <div key={seat.id} className="flex justify-between">
                  <span>
                    <span className="text-muted">{seat.zoneName}</span>{" "}
                    {seatLabel(seat.rowLabel, seat.seatNumber)}
                  </span>
                  <span className="text-body">{formatPrice(seat.price)}</span>
                </div>
              ))}
            </dd>
          </div>

          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>ยอดรวม</dt>
            <dd className="text-brand-600">{formatPrice(booking.totalAmount)}</dd>
          </div>
        </dl>
      </div>

      <Link
        href="/"
        className="block rounded-xl border border-line-strong bg-page py-3 text-center text-sm transition hover:bg-card"
      >
        จองคอนเสิร์ตอื่นต่อ
      </Link>
    </div>
  );
}
