import { z } from "zod";

const MAX_POSTGRES_INT = 2147483647;

const validDateString = z
  .string()
  .trim()
  .min(1, "Date is required")
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Date must be a valid date string",
  });

const validPrice = z
  .number()
  .finite("Price must be a valid number")
  .min(0, "Price must be 0 or greater")
  .max(99999999.99, "Price exceeds maximum allowed value");

export const eventIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Event ID must be a positive integer")
    .refine((value) => Number(value) <= MAX_POSTGRES_INT, {
      message: "Event ID is out of range",
    }),
});

export const listEventsQuerySchema = z.object({
  search: z.string().optional(),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: validDateString,
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z
    .number()
    .int("Total seats must be an integer")
    .positive("Total seats must be greater than 0")
    .max(MAX_POSTGRES_INT, "Total seats is out of range"),
  price: validPrice,
});

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").optional(),
    description: z
      .string()
      .trim()
      .min(1, "Description cannot be empty")
      .optional(),
    category: z.string().trim().min(1, "Category cannot be empty").optional(),
    date: validDateString.optional(),
    location: z.string().trim().min(1, "Location cannot be empty").optional(),
    total_seats: z
      .number()
      .int("Total seats must be an integer")
      .positive("Total seats must be greater than 0")
      .max(MAX_POSTGRES_INT, "Total seats is out of range")
      .optional(),
    price: validPrice.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
