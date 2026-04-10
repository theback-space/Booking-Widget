import { notFound } from "next/navigation";
import { getAppointmentById } from "@/app/actions/appointments";
import { AppointmentDetail } from "./appointment-detail";

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const appointment = await getAppointmentById(id);

  if (!appointment) {
    notFound();
  }

  return <AppointmentDetail appointment={appointment} />;
}
