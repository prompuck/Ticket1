"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback } from "react";

import { ErrorState, Loading } from "@/components/StateMessage";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

export default function EventListPage() {
  const loadEvents = useCallback(() => api.listEvents(), []);
  const { data: events, error, loading, reload } = useAsync(loadEvents);

  if (loading) return <Loading label="กำลังโหลดคอนเสิร์ต..." />;
  if (error) return <ErrorState title="โหลดรายการคอนเสิร์ตไม่สำเร็จ" description={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">เลือกคอนเสิร์ต</h1>
        <p className="mt-1 text-sm text-body">เลือกงานที่สนใจเพื่อดูโซนและผังที่นั่ง</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events?.map((event, index) => {
          const soldOut = event.seatsLeft === 0;

          return (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={event.posterUrl}
                  alt={event.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  priority={index < 3}
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white">
                  {formatDate(event.showAt)}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="space-y-1">
                  <h2 className="line-clamp-2 font-semibold leading-snug">{event.title}</h2>
                  <p className="text-sm text-brand-600">{event.artist}</p>
                  <p className="line-clamp-1 text-xs text-muted">{event.venue}</p>
                </div>

                <div className="mt-auto flex items-end justify-between border-t border-line pt-3">
                  <div>
                    <p className="text-[11px] text-muted">เริ่มต้น</p>
                    <p className="font-semibold">{formatPrice(event.minPrice)}</p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      soldOut ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-600"
                    }`}
                  >
                    {soldOut ? "เต็มแล้ว" : `เหลือ ${event.seatsLeft} ที่`}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
