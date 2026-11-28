import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { authRoutes } from "./modules/auth/auth.routes";
import { bookingRoutes } from "./modules/booking/booking.routes";
import { eventRoutes } from "./modules/event/event.routes";

export const app = express();

app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
