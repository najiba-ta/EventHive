import { pool } from "../../config/db";
import { JwtUserPayload } from "../../types";
import { AppError } from "../../utils/AppError";
import {
  countConfirmedBookingsForEvent,
  deleteEventById,
  EventRow,
  EventWithOrganizer,
  findAllEvents,
  findEventByIdForUpdate,
  findEventByIdWithOrganizer,
  getConfirmedTicketsSold,
  insertEvent,
  updateEventById,
  UpdateEventFields,
} from "./event.repository";
import { CreateEventInput, UpdateEventInput } from "./event.validation";

export async function createEvent(
  input: CreateEventInput,
  organizerId: number
): Promise<EventRow> {
  return insertEvent({
    title: input.title,
    description: input.description,
    category: input.category,
    date: input.date,
    location: input.location,
    total_seats: input.total_seats,
    price: input.price,
    organizer_id: organizerId,
  });
}

export async function getAllEvents(search?: string): Promise<EventRow[]> {
  return findAllEvents(search);
}

export async function getEventById(
  eventId: number
): Promise<EventWithOrganizer> {
  const event = await findEventByIdWithOrganizer(eventId);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
}

export async function updateEvent(
  eventId: number,
  input: UpdateEventInput,
  user: JwtUserPayload
): Promise<EventRow> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row so concurrent bookings cannot change sold count mid-update.
    const existingEvent = await findEventByIdForUpdate(client, eventId);

    if (!existingEvent) {
      throw new AppError(404, "Event not found");
    }

    if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
      throw new AppError(403, "You are not authorized to update this event");
    }

    const fieldsToUpdate: UpdateEventFields = {
      title: input.title,
      description: input.description,
      category: input.category,
      date: input.date,
      location: input.location,
      total_seats: input.total_seats,
      price: input.price,
    };

    if (input.total_seats !== undefined) {
      const confirmedSold = await getConfirmedTicketsSold(client, eventId);
      const recalculatedAvailableSeats = input.total_seats - confirmedSold;

      if (recalculatedAvailableSeats < 0) {
        throw new AppError(
          400,
          "Total seats cannot be less than already booked confirmed tickets"
        );
      }

      fieldsToUpdate.available_seats = recalculatedAvailableSeats;
    }

    const updatedEvent = await updateEventById(client, eventId, fieldsToUpdate);

    await client.query("COMMIT");
    return updatedEvent;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteEvent(
  eventId: number,
  user: JwtUserPayload
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingEvent = await findEventByIdForUpdate(client, eventId);

    if (!existingEvent) {
      throw new AppError(404, "Event not found");
    }

    if (user.role !== "organizer" || existingEvent.organizer_id !== user.id) {
      throw new AppError(403, "You are not authorized to delete this event");
    }

    const confirmedBookingsCount = await countConfirmedBookingsForEvent(
      client,
      eventId
    );

    if (confirmedBookingsCount > 0) {
      throw new AppError(400, "Cannot delete an event with confirmed bookings");
    }

    await deleteEventById(client, eventId);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
