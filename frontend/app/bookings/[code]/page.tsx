import { BookingResult } from "@/components/BookingResult";

export default async function BookingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <BookingResult code={code} />;
}
