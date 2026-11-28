import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  cancelBookingController,
  createBookingController,
  getUserBookingsController,
} from "./booking.controller";
import {
  bookingIdParamSchema,
  createBookingSchema,
} from "./booking.validation";

export const bookingRoutes = Router();

bookingRoutes.post(
  "/",
  authenticate,
  validate({ body: createBookingSchema }),
  createBookingController
);

bookingRoutes.get("/", authenticate, getUserBookingsController);

bookingRoutes.patch(
  "/:id/cancel",
  authenticate,
  validate({ params: bookingIdParamSchema }),
  cancelBookingController
);
