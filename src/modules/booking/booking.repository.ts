import { PoolClient } from "pg";
import { pool } from "../../config/db";
import { BookingStatus } from "../../types";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface UserBookingItem {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

export interface LockedEventForBooking {
  id: number;
  date: Date;
  available_seats: number;
  price: string;
  organizer_id: number;
}

interface UserBookingQueryRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

interface InsertBookingParams {
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
}

const BOOKING_COLUMNS = `
  id,
  event_id,
  attendee_id,
  tickets_booked,
  total_price,
  status,
  created_at,
  updated_at
`;

export async function findEventForUpdate(
  client: PoolClient,
  eventId: number
): Promise<LockedEventForBooking | null> {
  const query = `
    SELECT id, date, available_seats, price, organizer_id
    FROM events
    WHERE id = $1
    FOR UPDATE
  `;

  const result = await client.query<LockedEventForBooking>(query, [eventId]);
  return result.rows[0] ?? null;
}

export async function decrementEventSeats(
  client: PoolClient,
  eventId: number,
  ticketsBooked: number
): Promise<void> {
  const query = `
    UPDATE events
    SET available_seats = available_seats - $1,
        updated_at = NOW()
    WHERE id = $2
  `;

  await client.query(query, [ticketsBooked, eventId]);
}

export async function incrementEventSeats(
  client: PoolClient,
  eventId: number,
  ticketsToRestore: number
): Promise<void> {
  const query = `
    UPDATE events
    SET available_seats = available_seats + $1,
        updated_at = NOW()
    WHERE id = $2
  `;

  await client.query(query, [ticketsToRestore, eventId]);
}

export async function insertBooking(
  client: PoolClient,
  params: InsertBookingParams
): Promise<BookingRow> {
  const query = `
    INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
    VALUES ($1, $2, $3, $4, 'confirmed')
    RETURNING ${BOOKING_COLUMNS}
  `;

  const values = [
    params.event_id,
    params.attendee_id,
    params.tickets_booked,
    params.total_price,
  ];

  const result = await client.query<BookingRow>(query, values);
  return result.rows[0];
}

export async function findBookingsByAttendeeId(
  attendeeId: number
): Promise<UserBookingItem[]> {
  const query = `
    SELECT
      b.id,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at,
      e.id AS event_id,
      e.title AS event_title,
      e.date AS event_date,
      e.location AS event_location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
  `;

  const result = await pool.query<UserBookingQueryRow>(query, [attendeeId]);

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function findBookingByIdForUpdate(
  client: PoolClient,
  bookingId: number
): Promise<BookingRow | null> {
  const query = `
    SELECT ${BOOKING_COLUMNS}
    FROM bookings
    WHERE id = $1
    FOR UPDATE
  `;

  const result = await client.query<BookingRow>(query, [bookingId]);
  return result.rows[0] ?? null;
}

export async function markBookingCancelled(
  client: PoolClient,
  bookingId: number
): Promise<BookingRow> {
  const query = `
    UPDATE bookings
    SET status = 'cancelled',
        updated_at = NOW()
    WHERE id = $1
    RETURNING ${BOOKING_COLUMNS}
  `;

  const result = await client.query<BookingRow>(query, [bookingId]);
  return result.rows[0];
}
