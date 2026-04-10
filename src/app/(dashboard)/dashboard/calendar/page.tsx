"use client";

import { useCallback, useEffect, useState } from "react";
import { format, addDays, subDays, startOfWeek, addWeeks, subWeeks } from "date-fns";
import { getAppointmentsByDate } from "@/app/actions/appointments";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CalendarView = "day" | "week" | "month";

type Appointment = Awaited<ReturnType<typeof getAppointmentsByDate>>[number];

const STATUS_COLORS: Record<string, string> = {
  confirmed: "bg-blue-100 border-blue-300 text-blue-800",
  completed: "bg-green-100 border-green-300 text-green-800",
  cancelled: "bg-gray-100 border-gray-300 text-gray-500",
  no_show: "bg-red-100 border-red-300 text-red-800",
};

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7am to 9pm

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export default function CalendarPage() {
  const [view, setView] = useState<CalendarView>("day");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const dateStr = format(currentDate, "yyyy-MM-dd");
      const data = await getAppointmentsByDate(dateStr);
      setAppointments(data);
    } catch {
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [currentDate]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  function navigateBack() {
    if (view === "day") setCurrentDate(subDays(currentDate, 1));
    else if (view === "week") setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 30));
  }

  function navigateForward() {
    if (view === "day") setCurrentDate(addDays(currentDate, 1));
    else if (view === "week") setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 30));
  }

  function goToToday() {
    setCurrentDate(new Date());
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={navigateBack}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={navigateForward}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <h2 className="text-lg font-semibold">
            {format(currentDate, view === "day" ? "EEEE, MMMM d, yyyy" : "MMMM yyyy")}
          </h2>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as CalendarView)}>
          <TabsList>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "day" && (
        <DayView appointments={appointments} loading={loading} />
      )}

      {view === "week" && (
        <WeekView currentDate={currentDate} appointments={appointments} />
      )}

      {view === "month" && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Month view coming soon. Use day or week view for now.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DayView({
  appointments,
  loading,
}: {
  appointments: Appointment[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          Loading...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="relative">
          {HOURS.map((hour) => (
            <div key={hour} className="flex border-b last:border-b-0">
              <div className="w-20 flex-shrink-0 border-r px-3 py-3 text-right text-xs text-muted-foreground">
                {hour === 12 ? "12 PM" : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
              </div>
              <div className="relative min-h-[60px] flex-1" />
            </div>
          ))}

          {/* Appointment blocks */}
          {appointments.map((appt) => {
            const startMinutes = timeToMinutes(appt.startTime);
            const endMinutes = timeToMinutes(appt.endTime);
            const top = ((startMinutes - 7 * 60) / 60) * 60;
            const height = Math.max(((endMinutes - startMinutes) / 60) * 60, 30);

            return (
              <a
                key={appt.id}
                href={`/dashboard/appointments/${appt.id}`}
                className={cn(
                  "absolute left-20 right-2 rounded-md border px-2 py-1 text-xs transition-opacity hover:opacity-80",
                  STATUS_COLORS[appt.status] ?? "bg-gray-100 border-gray-300"
                )}
                style={{ top: `${top}px`, height: `${height}px` }}
              >
                <div className="font-medium">
                  {appt.startTime} - {appt.client.firstName} {appt.client.lastName}
                </div>
                <div className="truncate">{appt.service.name}</div>
                {appt.provider && (
                  <div className="truncate text-[10px] opacity-75">
                    {appt.provider.displayName}
                  </div>
                )}
              </a>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function WeekView({
  currentDate,
  appointments,
}: {
  currentDate: Date;
  appointments: Appointment[];
}) {
  const weekStart = startOfWeek(currentDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <Card>
      <CardHeader className="p-0">
        <div className="grid grid-cols-7 border-b">
          {days.map((day) => (
            <div key={day.toISOString()} className="border-r p-2 text-center last:border-r-0">
              <div className="text-xs text-muted-foreground">{format(day, "EEE")}</div>
              <div className="text-sm font-medium">{format(day, "d")}</div>
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid min-h-[400px] grid-cols-7">
          {days.map((day) => {
            const dayStr = format(day, "yyyy-MM-dd");
            const dayAppts = appointments.filter((a) => a.date === dayStr);

            return (
              <div key={dayStr} className="border-r p-1 last:border-r-0">
                {dayAppts.map((appt) => (
                  <a
                    key={appt.id}
                    href={`/dashboard/appointments/${appt.id}`}
                    className={cn(
                      "mb-1 block rounded px-1 py-0.5 text-[10px] leading-tight",
                      STATUS_COLORS[appt.status] ?? "bg-gray-100"
                    )}
                  >
                    <span className="font-medium">{appt.startTime}</span>{" "}
                    {appt.client.firstName}
                  </a>
                ))}
                {dayAppts.length === 0 && (
                  <div className="text-center text-xs text-muted-foreground pt-4">--</div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
