import { z } from "zod";

const MAX_POSTGRES_INT = 2147483647;

export const createBookingSchema = z.object({
  event_id: z
    .number()
    .int("Event ID must be an integer")
    .positive("Event ID must be a positive integer")
    .max(MAX_POSTGRES_INT, "Event ID is out of range"),
  tickets_booked: z
    .number()
    .int("Tickets booked must be an integer")
    .min(1, "Must be at least 1")
    .max(MAX_POSTGRES_INT, "Tickets booked is out of range"),
});

export const bookingIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Booking ID must be a positive integer")
    .refine((value) => Number(value) <= MAX_POSTGRES_INT, {
      message: "Booking ID is out of range",
    }),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
