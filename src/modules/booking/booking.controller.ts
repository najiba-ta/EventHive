import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import {
  cancelBooking,
  createBooking,
  getUserBookings,
} from "./booking.service";
import { CreateBookingInput } from "./booking.validation";

export async function createBookingController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const input = req.body as CreateBookingInput;
  const booking = await createBooking(input, req.user.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
}

export async function getUserBookingsController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const bookings = await getUserBookings(req.user.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
}

export async function cancelBookingController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const bookingId = Number(req.params.id);
  const cancelledBooking = await cancelBooking(bookingId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: cancelledBooking,
  });
}
