import { Router } from "express";
import {
  authenticate,
  requireOrganizer,
} from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createEventController,
  deleteEventController,
  getAllEventsController,
  getEventByIdController,
  updateEventController,
} from "./event.controller";
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./event.validation";

export const eventRoutes = Router();

eventRoutes.post(
  "/",
  authenticate,
  requireOrganizer,
  validate({ body: createEventSchema }),
  createEventController
);

eventRoutes.get(
  "/",
  validate({ query: listEventsQuerySchema }),
  getAllEventsController
);

eventRoutes.get(
  "/:id",
  validate({ params: eventIdParamSchema }),
  getEventByIdController
);

eventRoutes.patch(
  "/:id",
  authenticate,
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  updateEventController
);

eventRoutes.delete(
  "/:id",
  authenticate,
  validate({ params: eventIdParamSchema }),
  deleteEventController
);
