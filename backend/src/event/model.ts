export type Event = {
  id: string;
  title: string;
  artist: string;
  venue: string;
  description: string;
  posterUrl: string;
  showAt: string;
  minPrice: number;
  maxPrice: number;
  seatsLeft: number;
};

export type EventDetail = Event & {
  zones: Zone[];
};

export type Zone = {
  id: string;
  name: string;
  price: number;
  color: string;
  rowCount: number;
  seatsPerRow: number;
  totalSeats: number;
  availableSeats: number;
};

export type Seat = {
  id: string;
  rowLabel: string;
  seatNumber: number;
  booked: boolean;
};
