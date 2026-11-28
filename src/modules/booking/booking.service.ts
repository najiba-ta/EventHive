import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import {
  BookingRow,
  decrementEventSeats,
  findBookingByIdForUpdate,
  findBookingsByAttendeeId,
  findEventForUpdate,
  incrementEventSeats,
  insertBooking,
  markBookingCancelled,
  UserBookingItem,
} from "./booking.repository";
import { CreateBookingInput } from "./booking.validation";

function calculateTotalPrice(unitPrice: string, ticketsBooked: number): string {
  // Multiply in integer cents to avoid JavaScript floating-point rounding drift.
  const priceInCents = Math.round(Number(unitPrice) * 100);
  const totalInCents = priceInCents * ticketsBooked;
  return (totalInCents / 100).toFixed(2);
}

export async function createBooking(
  input: CreateBookingInput,
  attendeeId: number
): Promise<BookingRow> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row first so concurrent bookings cannot oversell seats.
    const event = await findEventForUpdate(client, input.event_id);

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.organizer_id === attendeeId) {
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events"
      );
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for a past event");
    }

    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = calculateTotalPrice(event.price, input.tickets_booked);

    await decrementEventSeats(client, event.id, input.tickets_booked);

    const booking = await insertBooking(client, {
      event_id: event.id,
      attendee_id: attendeeId,
      tickets_booked: input.tickets_booked,
      total_price: totalPrice,
    });

    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getUserBookings(
  attendeeId: number
): Promise<UserBookingItem[]> {
  return findBookingsByAttendeeId(attendeeId);
}

export async function cancelBooking(
  bookingId: number,
  userId: number
): Promise<BookingRow> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the booking row so concurrent cancel requests cannot restore seats twice.
    const booking = await findBookingByIdForUpdate(client, bookingId);

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // Lock the parent event row before checking its date and restoring seats.
    const event = await findEventForUpdate(client, booking.event_id);

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after the event has started"
      );
    }

    const cancelledBooking = await markBookingCancelled(client, booking.id);
    await incrementEventSeats(client, booking.event_id, booking.tickets_booked);

    await client.query("COMMIT");
    return cancelledBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
