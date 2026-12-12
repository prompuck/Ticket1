"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { CustomerForm, type CustomerInfo } from "@/components/CustomerForm";
import { SeatMap } from "@/components/SeatMap";
import { StepIndicator } from "@/components/StepIndicator";
import { SummaryBar } from "@/components/SummaryBar";
import { ErrorState, Loading } from "@/components/StateMessage";
import { ZoneSelector } from "@/components/ZoneSelector";
import { ApiError, MAX_SEATS_PER_BOOKING, api, type Seat, type Zone } from "@/lib/api";
import { formatDateTime, formatPrice, seatLabel } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

export function BookingFlow({ eventId }: { eventId: string }) {
  const router = useRouter();

  const loadEvent = useCallback(() => api.getEvent(eventId), [eventId]);
  const { data: event, error, loading, reload } = useAsync(loadEvent);

  const [zone, setZone] = useState<Zone | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const loadSeats = useCallback(() => (zone ? api.listSeats(zone.id) : Promise.resolve([])), [zone]);
  const seatsState = useAsync(loadSeats);

  if (loading) return <Loading label="กำลังโหลดข้อมูลคอนเสิร์ต..." />;
  if (error || !event) {
    return <ErrorState title="โหลดข้อมูลคอนเสิร์ตไม่สำเร็จ" description={error ?? undefined} onRetry={reload} />;
  }

  const total = selectedSeats.length * (zone?.price ?? 0);
  const seatLabels = selectedSeats.map((s) => seatLabel(s.rowLabel, s.seatNumber));

  const selectZone = (next: Zone) => {
    setZone(next);
    setSelectedSeats([]);
    setBookingError(null);
    setStep(2);
  };

  const toggleSeat = (seat: Seat) => {
    setBookingError(null);
    setSelectedSeats((current) =>
      current.some((s) => s.id === seat.id)
        ? current.filter((s) => s.id !== seat.id)
        : [...current, seat],
    );
  };

  const goBack = () => {
    setBookingError(null);
    setStep((current) => Math.max(1, current - 1));
  };

  const submitBooking = async (info: CustomerInfo) => {
    if (!zone) return;

    setSubmitting(true);
    setBookingError(null);

    try {
      const booking = await api.createBooking({
        eventId: event.id,
        zoneId: zone.id,
        seatIds: selectedSeats.map((s) => s.id),
        customerName: info.name,
        customerEmail: info.email,
        customerPhone: info.phone,
      });
      router.push(`/bookings/${booking.bookingCode}`);
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      setBookingError(apiError?.message ?? "ไม่สามารถทำรายการจองได้");

      // ที่นั่งถูกจองตัดหน้า: ย้อนกลับไปหน้าผังที่นั่งพร้อมโหลดสถานะล่าสุด
      if (apiError?.code === "SEAT_TAKEN") {
        setSelectedSeats([]);
        setStep(2);
        seatsState.reload();
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-2">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-body hover:text-heading">
        ← กลับไปหน้ารายการคอนเสิร์ต
      </Link>

      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <div className="flex gap-4 p-3 sm:items-center sm:p-4">
          <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl sm:w-24">
            <Image
              src={event.posterUrl}
              alt={event.title}
              fill
              sizes="96px"
              priority
              className="object-cover"
            />
          </div>
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-lg font-semibold leading-snug">{event.title}</h1>
            <p className="text-sm text-brand-600">{event.artist}</p>
            <p className="text-sm text-body">{event.venue}</p>
            <p className="text-xs text-muted">{formatDateTime(event.showAt)}</p>
          </div>
        </div>
      </div>

      <StepIndicator current={step} />

      {bookingError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {bookingError}
        </p>
      )}

      {step === 1 && (
        <section className="space-y-3">
          <h2 className="font-medium">เลือกประเภทบัตร</h2>
          <ZoneSelector zones={event.zones} selectedId={zone?.id} onSelect={selectZone} />
        </section>
      )}

      {step === 2 && zone && (
        <section className="space-y-4 rounded-2xl border border-line bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">
              เลือกที่นั่ง <span className="text-brand-600">{zone.name}</span>
            </h2>
            <button type="button" onClick={goBack} className="text-sm text-body hover:text-heading">
              เปลี่ยนโซน
            </button>
          </div>

          <p className="text-xs text-muted">เลือกได้สูงสุด {MAX_SEATS_PER_BOOKING} ที่นั่งต่อหนึ่งรายการ</p>

          {seatsState.loading && <Loading label="กำลังโหลดผังที่นั่ง..." />}
          {seatsState.error && (
            <ErrorState
              title="โหลดผังที่นั่งไม่สำเร็จ"
              description={seatsState.error}
              onRetry={seatsState.reload}
            />
          )}
          {seatsState.data && (
            <SeatMap
              seats={seatsState.data}
              selectedIds={selectedSeats.map((s) => s.id)}
              color={zone.color}
              maxSeats={MAX_SEATS_PER_BOOKING}
              onToggle={toggleSeat}
            />
          )}
        </section>
      )}

      {step === 3 && zone && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">ข้อมูลผู้จอง</h2>
            <button type="button" onClick={goBack} className="text-sm text-body hover:text-heading">
              เลือกที่นั่งใหม่
            </button>
          </div>

          <dl className="space-y-2 rounded-2xl border border-line bg-card p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">โซน</dt>
              <dd>{zone.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">ที่นั่ง</dt>
              <dd className="text-right">{seatLabels.join(", ")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">จำนวน</dt>
              <dd>
                {selectedSeats.length} ใบ × {formatPrice(zone.price)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 font-semibold">
              <dt>รวมทั้งหมด</dt>
              <dd className="text-brand-600">{formatPrice(total)}</dd>
            </div>
          </dl>

          <CustomerForm submitting={submitting} onSubmit={submitBooking} />
        </section>
      )}

      {step > 1 && (
        // key={step} เพื่อให้ปุ่ม "ดำเนินการต่อ" กับ "ยืนยันการจอง" เป็นคนละ element
        <SummaryBar
          key={step}
          seatLabels={seatLabels}
          total={total}
          actionLabel={step === 2 ? "ดำเนินการต่อ" : "ยืนยันการจอง"}
          disabled={selectedSeats.length === 0}
          submitting={submitting}
          formId={step === 3 ? "customer-form" : undefined}
          onAction={step === 2 ? () => setStep(3) : undefined}
        />
      )}
    </div>
  );
}
