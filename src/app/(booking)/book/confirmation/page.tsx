import { db } from "@/lib/db";
import { appointments, services, providers, clients } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";

export const metadata = {
  title: "Booking Confirmed",
  description: "Your appointment has been confirmed.",
};

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ appointment_id?: string }>;
}) {
  const params = await searchParams;
  const appointmentId = params.appointment_id;

  if (!appointmentId) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <p className="text-gray-500">No appointment information found.</p>
        <Link href="/book" className="mt-4 text-indigo-600 hover:underline">
          Book a new appointment
        </Link>
      </div>
    );
  }

  const appointment = db
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .get();

  if (!appointment) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <p className="text-gray-500">Appointment not found.</p>
        <Link href="/book" className="mt-4 text-indigo-600 hover:underline">
          Book a new appointment
        </Link>
      </div>
    );
  }

  const service = db
    .select()
    .from(services)
    .where(eq(services.id, appointment.serviceId))
    .get();

  const provider = db
    .select()
    .from(providers)
    .where(eq(providers.id, appointment.providerId))
    .get();

  const client = db
    .select()
    .from(clients)
    .where(eq(clients.id, appointment.clientId))
    .get();

  return (
    <div className="mx-auto max-w-lg space-y-8 py-8">
      {/* Success icon */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-emerald-500 shadow-lg shadow-green-200">
          <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="mt-6 text-2xl font-bold text-gray-900">Booking Confirmed!</h2>
        <p className="mt-2 text-sm text-gray-500">
          A confirmation email will be sent to {client?.email ?? "your email address"}.
        </p>
      </div>

      {/* Appointment details */}
      <div className="rounded-xl border bg-white p-6 shadow-sm space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Service</p>
          <p className="mt-1 font-semibold text-gray-900">{service?.name ?? "N/A"}</p>
        </div>

        <div className="h-px bg-gray-100" />

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Provider</p>
          <p className="mt-1 font-semibold text-gray-900">{provider?.displayName ?? "N/A"}</p>
        </div>

        <div className="h-px bg-gray-100" />

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Date & Time</p>
          <p className="mt-1 font-semibold text-gray-900">{formatDate(appointment.date)}</p>
          <p className="text-sm text-gray-600">
            {formatTime(appointment.startTime)} &ndash; {formatTime(appointment.endTime)}
          </p>
        </div>

        <div className="h-px bg-gray-100" />

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Client</p>
          <p className="mt-1 font-semibold text-gray-900">
            {client ? `${client.firstName} ${client.lastName}` : "N/A"}
          </p>
          {client?.email && <p className="text-sm text-gray-600">{client.email}</p>}
        </div>
      </div>

      <div className="text-center">
        <Link
          href="/book"
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:shadow-lg hover:shadow-indigo-300"
        >
          Book Another Appointment
        </Link>
      </div>
    </div>
  );
}
