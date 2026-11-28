import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.service";
import { CreateEventInput, UpdateEventInput } from "./event.validation";

export async function createEventController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const input = req.body as CreateEventInput;
  const event = await createEvent(input, req.user.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
}

export async function getAllEventsController(
  req: Request,
  res: Response
): Promise<void> {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const events = await getAllEvents(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
}

export async function getEventByIdController(
  req: Request,
  res: Response
): Promise<void> {
  const eventId = Number(req.params.id);
  const event = await getEventById(eventId);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
}

export async function updateEventController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const eventId = Number(req.params.id);
  const input = req.body as UpdateEventInput;
  const updatedEvent = await updateEvent(eventId, input, req.user);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: updatedEvent,
  });
}

export async function deleteEventController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const eventId = Number(req.params.id);
  await deleteEvent(eventId, req.user);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
}
