export type UserRole = "attendee" | "organizer";

export type BookingStatus = "confirmed" | "cancelled";

export interface JwtUserPayload {
  id: number;
  role: UserRole;
}

export interface ErrorDetail {
  field?: string;
  message: string;
}
