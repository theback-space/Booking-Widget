"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateAppointmentStatus } from "@/app/actions/appointments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SoapNotesForm } from "@/components/dashboard/soap-notes-form";
import {
  User,
  Scissors,
  UserCog,
  DoorOpen,
  CreditCard,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
} from "lucide-react";

type AppointmentData = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  bookingNotes: string | null;
  cancellationReason: string | null;
  client: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    dateOfBirth: string | null;
    notes: string | null;
  };
  provider: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
    price: number;
    category: string | null;
  };
  room: {
    id: string;
    name: string;
  } | null;
  sessionNotes: {
    subjective: string | null;
    objective: string | null;
    assessment: string | null;
    plan: string | null;
  } | null;
  payment: {
    id: string;
    amount: number;
    status: string;
    method: string;
  } | null;
};

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  confirmed: "default",
  completed: "secondary",
  cancelled: "destructive",
  no_show: "outline",
};

export function AppointmentDetail({ appointment }: { appointment: AppointmentData }) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  async function handleStatusChange(status: string) {
    setUpdating(true);
    try {
      await updateAppointmentStatus(appointment.id, status);
      router.refresh();
    } catch {
      // handle error
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            {appointment.client.firstName} {appointment.client.lastName}
          </h2>
          <p className="text-muted-foreground">
            {appointment.date} at {appointment.startTime} - {appointment.endTime}
          </p>
        </div>
        <Badge variant={STATUS_VARIANTS[appointment.status] ?? "outline"} className="text-sm w-fit">
          {appointment.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left column */}
        <div className="space-y-6">
          {/* Client Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4" />
                Client Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span>{appointment.client.firstName} {appointment.client.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email</span>
                <span>{appointment.client.email}</span>
              </div>
              {appointment.client.phone && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Phone</span>
                  <span>{appointment.client.phone}</span>
                </div>
              )}
              {appointment.client.dateOfBirth && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">DOB</span>
                  <span>{appointment.client.dateOfBirth}</span>
                </div>
              )}
              {appointment.client.notes && (
                <div>
                  <span className="text-muted-foreground">Notes</span>
                  <p className="mt-1">{appointment.client.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service / Provider / Room */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Scissors className="h-4 w-4" />
                Appointment Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service</span>
                <span>{appointment.service.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span>{appointment.service.durationMinutes} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Price</span>
                <span>${(appointment.service.price / 100).toFixed(2)}</span>
              </div>
              {appointment.service.category && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span>{appointment.service.category}</span>
                </div>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  <UserCog className="h-3 w-3" /> Provider
                </span>
                <span>{appointment.provider.displayName}</span>
              </div>
              {appointment.room && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <DoorOpen className="h-3 w-3" /> Room
                  </span>
                  <span>{appointment.room.name}</span>
                </div>
              )}
              {appointment.bookingNotes && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Booking Notes</span>
                    <p className="mt-1">{appointment.bookingNotes}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {appointment.payment ? (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount</span>
                    <span>${(appointment.payment.amount / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant={appointment.payment.status === "succeeded" ? "secondary" : "outline"}>
                      {appointment.payment.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Method</span>
                    <span className="capitalize">{appointment.payment.method.replace("_", " ")}</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No payment recorded.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Status Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Manage Status</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {appointment.status === "confirmed" && (
                <>
                  <Button
                    size="sm"
                    onClick={() => handleStatusChange("completed")}
                    disabled={updating}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Mark Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleStatusChange("cancelled")}
                    disabled={updating}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange("no_show")}
                    disabled={updating}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4" />
                    No Show
                  </Button>
                </>
              )}
              {appointment.status === "completed" && (
                <p className="text-sm text-muted-foreground">This appointment is completed.</p>
              )}
              {appointment.status === "cancelled" && (
                <div className="text-sm text-muted-foreground">
                  <p>This appointment was cancelled.</p>
                  {appointment.cancellationReason && (
                    <p className="mt-1">Reason: {appointment.cancellationReason}</p>
                  )}
                </div>
              )}
              {appointment.status === "no_show" && (
                <p className="text-sm text-muted-foreground">Client did not show up.</p>
              )}
              <Button variant="outline" size="sm" disabled>
                <FileText className="mr-2 h-4 w-4" />
                Send Intake Form
              </Button>
            </CardContent>
          </Card>

          {/* SOAP Notes */}
          <Card>
            <CardContent className="pt-6">
              <SoapNotesForm
                appointmentId={appointment.id}
                initialData={appointment.sessionNotes}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
