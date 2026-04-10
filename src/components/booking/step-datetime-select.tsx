"use client";

import { useEffect, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getAvailableSlotsAction } from "@/app/actions/booking";
import type { TimeSlot, BookingState } from "@/types";

interface StepDateTimeSelectProps {
  selectedService: BookingState["selectedService"];
  selectedProvider: BookingState["selectedProvider"];
  selectedDate: BookingState["selectedDate"];
  selectedTimeSlot: BookingState["selectedTimeSlot"];
  onSelectDate: (date: string) => void;
  onSelectTimeSlot: (slot: TimeSlot) => void;
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function groupSlots(slots: TimeSlot[]) {
  const morning: TimeSlot[] = [];
  const afternoon: TimeSlot[] = [];

  for (const slot of slots) {
    const minutes = timeToMinutes(slot.startTime);
    if (minutes < 720) {
      morning.push(slot);
    } else {
      afternoon.push(slot);
    }
  }

  return { morning, afternoon };
}

export function StepDateTimeSelect({
  selectedService,
  selectedProvider,
  selectedDate,
  selectedTimeSlot,
  onSelectDate,
  onSelectTimeSlot,
}: StepDateTimeSelectProps) {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  useEffect(() => {
    if (!selectedDate || !selectedService) return;

    setLoadingSlots(true);
    setSlots([]);

    const providerId = selectedProvider?.id ?? "any";

    getAvailableSlotsAction(providerId, selectedService.id, selectedDate).then((data) => {
      setSlots(data);
      setLoadingSlots(false);
    });
  }, [selectedDate, selectedService, selectedProvider]);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    onSelectDate(`${year}-${month}-${day}`);
  };

  const calendarDate = selectedDate ? new Date(selectedDate + "T00:00:00") : undefined;
  const { morning, afternoon } = groupSlots(slots);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Pick a Date & Time</h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose your preferred appointment date and time slot.
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Calendar */}
        <div className="flex-shrink-0">
          <Calendar
            mode="single"
            selected={calendarDate}
            onSelect={handleDateSelect}
            disabled={(date) => date < today}
            className="rounded-xl border shadow-sm"
          />
        </div>

        {/* Time slots */}
        <div className="flex-1 min-w-0">
          {!selectedDate && (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-gray-300 p-8">
              <p className="text-sm text-gray-400">Select a date to view available times</p>
            </div>
          )}

          {selectedDate && loadingSlots && (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          )}

          {selectedDate && !loadingSlots && slots.length === 0 && (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-gray-300 p-8">
              <p className="text-sm text-gray-400">No available times for this date</p>
            </div>
          )}

          {selectedDate && !loadingSlots && slots.length > 0 && (
            <div className="space-y-5">
              {morning.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Morning
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {morning.map((slot) => {
                      const isSelected =
                        selectedTimeSlot?.startTime === slot.startTime &&
                        selectedTimeSlot?.providerId === slot.providerId;

                      return (
                        <Button
                          key={`${slot.providerId}-${slot.startTime}`}
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          className={cn(
                            "text-xs transition-all",
                            isSelected
                              ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md"
                              : "hover:border-indigo-300 hover:text-indigo-600"
                          )}
                          onClick={() => onSelectTimeSlot(slot)}
                        >
                          {formatTime(slot.startTime)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}

              {afternoon.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Afternoon
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {afternoon.map((slot) => {
                      const isSelected =
                        selectedTimeSlot?.startTime === slot.startTime &&
                        selectedTimeSlot?.providerId === slot.providerId;

                      return (
                        <Button
                          key={`${slot.providerId}-${slot.startTime}`}
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          className={cn(
                            "text-xs transition-all",
                            isSelected
                              ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md"
                              : "hover:border-indigo-300 hover:text-indigo-600"
                          )}
                          onClick={() => onSelectTimeSlot(slot)}
                        >
                          {formatTime(slot.startTime)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
