import { BookingWizard } from "@/components/booking/booking-wizard";

export const metadata = {
  title: "Book an Appointment",
  description: "Schedule your massage appointment online.",
};

export default function BookPage() {
  return <BookingWizard />;
}
