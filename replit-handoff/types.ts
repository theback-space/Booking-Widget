import type { InferSelectModel } from "drizzle-orm";
import type * as schema from "./schema-postgres";

export type User = InferSelectModel<typeof schema.users>;
export type Provider = InferSelectModel<typeof schema.providers>;
export type Client = InferSelectModel<typeof schema.clients>;
export type Service = InferSelectModel<typeof schema.services>;
export type Room = InferSelectModel<typeof schema.rooms>;
export type Availability = InferSelectModel<typeof schema.availability>;
export type AvailabilityOverride = InferSelectModel<typeof schema.availabilityOverrides>;
export type Appointment = InferSelectModel<typeof schema.appointments>;
export type SessionNote = InferSelectModel<typeof schema.sessionNotes>;
export type Payment = InferSelectModel<typeof schema.payments>;
export type GiftCard = InferSelectModel<typeof schema.giftCards>;
export type GiftCardTransaction = InferSelectModel<typeof schema.giftCardTransactions>;
export type FormTemplate = InferSelectModel<typeof schema.formTemplates>;
export type FormSubmission = InferSelectModel<typeof schema.formSubmissions>;

export type TimeSlot = {
  providerId: string;
  providerName: string;
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  roomId?: string;
};

export type BookingState = {
  step: 1 | 2 | 3 | 4 | 5;
  selectedService: Service | null;
  selectedProvider: (Provider & { availableSlots?: TimeSlot[] }) | null;
  selectedDate: string | null;
  selectedTimeSlot: TimeSlot | null;
  clientInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    notes: string;
  } | null;
  giftCardCode: string | null;
  giftCardBalance: number | null;
  giftCardId: string | null;
};

export type BookingAction =
  | { type: "SET_SERVICE"; payload: Service }
  | { type: "SET_PROVIDER"; payload: Provider | null }
  | { type: "SET_DATE"; payload: string }
  | { type: "SET_TIME_SLOT"; payload: TimeSlot }
  | { type: "SET_CLIENT_INFO"; payload: BookingState["clientInfo"] }
  | { type: "SET_GIFT_CARD"; payload: { code: string; balance: number; id: string } }
  | { type: "CLEAR_GIFT_CARD" }
  | { type: "GO_TO_STEP"; payload: BookingState["step"] }
  | { type: "RESET" };

export type FormField = {
  type: "text" | "textarea" | "checkbox" | "radio" | "select" | "date";
  label: string;
  required: boolean;
  options?: string[];
};

export type AppointmentWithDetails = Appointment & {
  client: Client;
  provider: Provider;
  service: Service;
  room: Room | null;
  sessionNote: SessionNote | null;
  payment: Payment | null;
};

export type Settings = Record<string, string>;
