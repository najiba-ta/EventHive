import { Pool, PoolClient } from "pg";
import { pool } from "../../config/db";

type DbClient = Pool | PoolClient;

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRow {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

interface EventWithOrganizerQueryRow extends EventRow {
  organizer_user_id: number;
  organizer_name: string;
  organizer_email: string;
}

interface CreateEventParams {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface UpdateEventFields {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  available_seats?: number;
  price?: number;
}

const EVENT_COLUMNS = `
  id,
  title,
  description,
  category,
  date,
  location,
  total_seats,
  available_seats,
  price,
  organizer_id,
  created_at,
  updated_at
`;

export async function insertEvent(params: CreateEventParams): Promise<EventRow> {
  const query = `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING ${EVENT_COLUMNS}
  `;

  const values = [
    params.title,
    params.description,
    params.category,
    params.date,
    params.location,
    params.total_seats,
    params.price,
    params.organizer_id,
  ];

  const result = await pool.query<EventRow>(query, values);
  return result.rows[0];
}

export async function findAllEvents(search?: string): Promise<EventRow[]> {
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    const query = `
      SELECT ${EVENT_COLUMNS}
      FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC, id DESC
    `;

    const result = await pool.query<EventRow>(query, [`%${trimmedSearch}%`]);
    return result.rows;
  }

  const query = `
    SELECT ${EVENT_COLUMNS}
    FROM events
    ORDER BY created_at DESC, id DESC
  `;

  const result = await pool.query<EventRow>(query);
  return result.rows;
}

export async function findEventByIdWithOrganizer(
  eventId: number
): Promise<EventWithOrganizer | null> {
  const query = `
    SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,
      e.created_at,
      e.updated_at,
      u.id AS organizer_user_id,
      u.name AS organizer_name,
      u.email AS organizer_email
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1
  `;

  const result = await pool.query<EventWithOrganizerQueryRow>(query, [eventId]);
  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_user_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function findEventByIdForUpdate(
  client: PoolClient,
  eventId: number
): Promise<EventRow | null> {
  const query = `
    SELECT ${EVENT_COLUMNS}
    FROM events
    WHERE id = $1
    FOR UPDATE
  `;

  const result = await client.query<EventRow>(query, [eventId]);
  return result.rows[0] ?? null;
}

export async function getConfirmedTicketsSold(
  client: DbClient,
  eventId: number
): Promise<number> {
  const query = `
    SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold_tickets
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
  `;

  const result = await client.query<{ sold_tickets: number }>(query, [eventId]);
  return result.rows[0].sold_tickets;
}

export async function countConfirmedBookingsForEvent(
  client: DbClient,
  eventId: number
): Promise<number> {
  const query = `
    SELECT COUNT(*)::int AS confirmed_count
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
  `;

  const result = await client.query<{ confirmed_count: number }>(query, [
    eventId,
  ]);
  return result.rows[0].confirmed_count;
}

export async function updateEventById(
  client: DbClient,
  eventId: number,
  fields: UpdateEventFields
): Promise<EventRow> {
  const allowedColumns: Array<keyof UpdateEventFields> = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "available_seats",
    "price",
  ];

  const setClauses: string[] = [];
  const values: unknown[] = [];

  for (const column of allowedColumns) {
    const value = fields[column];
    if (value !== undefined) {
      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  setClauses.push("updated_at = NOW()");
  values.push(eventId);

  const query = `
    UPDATE events
    SET ${setClauses.join(", ")}
    WHERE id = $${values.length}
    RETURNING ${EVENT_COLUMNS}
  `;

  const result = await client.query<EventRow>(query, values);
  return result.rows[0];
}

export async function deleteEventById(
  client: DbClient,
  eventId: number
): Promise<void> {
  await client.query("DELETE FROM events WHERE id = $1", [eventId]);
}
