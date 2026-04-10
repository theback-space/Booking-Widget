"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { createBooking } from "@/app/actions/booking";
import type { BookingState } from "@/types";

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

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

interface StepPaymentProps {
  state: BookingState;
}

export function StepPayment({ state }: StepPaymentProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { selectedService, selectedProvider, selectedDate, selectedTimeSlot, clientInfo } = state;

  if (!selectedService || !selectedDate || !selectedTimeSlot || !clientInfo) {
    return <p className="text-red-500">Missing booking details. Please go back and complete all steps.</p>;
  }

  const servicePrice = selectedService.price;
  const giftCardDiscount = state.giftCardBalance
    ? Math.min(state.giftCardBalance, servicePrice)
    : 0;
  const totalDue = servicePrice - giftCardDiscount;

  const handleComplete = async () => {
    setSubmitting(true);
    setError(null);

    const result = await createBooking({
      serviceId: selectedService.id,
      providerId: selectedTimeSlot.providerId,
      date: selectedDate,
      startTime: selectedTimeSlot.startTime,
      endTime: selectedTimeSlot.endTime,
      roomId: selectedTimeSlot.roomId,
      firstName: clientInfo.firstName,
      lastName: clientInfo.lastName,
      email: clientInfo.email,
      phone: clientInfo.phone,
      notes: clientInfo.notes,
      giftCardId: state.giftCardId ?? undefined,
      giftCardCode: state.giftCardCode ?? undefined,
    });

    if (!result.success) {
      setError(result.error ?? "Something went wrong. Please try again.");
      setSubmitting(false);
      return;
    }

    if (result.paymentComplete) {
      router.push(`/book/confirmation?appointment_id=${result.appointmentId}`);
    } else if (result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Review & Pay</h2>
        <p className="mt-1 text-sm text-gray-500">Please review your booking details below.</p>
      </div>

      <div className="rounded-xl border bg-white p-5 space-y-4">
        {/* Service */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Service</p>
            <p className="font-semibold text-gray-900">{selectedService.name}</p>
            <p className="text-xs text-gray-400">{selectedService.durationMinutes} minutes</p>
          </div>
          <p className="text-lg font-bold text-indigo-600">{formatPrice(servicePrice)}</p>
        </div>

        <Separator />

        {/* Provider */}
        <div>
          <p className="text-sm font-medium text-gray-500">Provider</p>
          <p className="font-semibold text-gray-900">
            {selectedProvider ? selectedProvider.displayName : selectedTimeSlot.providerName}
          </p>
        </div>

        <Separator />

        {/* Date & Time */}
        <div>
          <p className="text-sm font-medium text-gray-500">Date & Time</p>
          <p className="font-semibold text-gray-900">{formatDate(selectedDate)}</p>
          <p className="text-sm text-gray-600">
            {formatTime(selectedTimeSlot.startTime)} &ndash; {formatTime(selectedTimeSlot.endTime)}
          </p>
        </div>

        <Separator />

        {/* Contact */}
        <div>
          <p className="text-sm font-medium text-gray-500">Contact</p>
          <p className="font-semibold text-gray-900">
            {clientInfo.firstName} {clientInfo.lastName}
          </p>
          <p className="text-sm text-gray-600">{clientInfo.email}</p>
          {clientInfo.phone && <p className="text-sm text-gray-600">{clientInfo.phone}</p>}
          {clientInfo.notes && (
            <p className="mt-1 text-xs italic text-gray-400">{clientInfo.notes}</p>
          )}
        </div>
      </div>

      {/* Price breakdown */}
      <div className="rounded-xl border bg-gray-50/50 p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">{selectedService.name}</span>
          <span className="font-medium">{formatPrice(servicePrice)}</span>
        </div>

        {giftCardDiscount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-green-600">Gift card ({state.giftCardCode})</span>
            <span className="font-medium text-green-600">-{formatPrice(giftCardDiscount)}</span>
          </div>
        )}

        <Separator />

        <div className="flex justify-between">
          <span className="font-semibold text-gray-900">Total Due</span>
          <span className="text-xl font-bold text-indigo-600">{formatPrice(totalDue)}</span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <Button
        onClick={handleComplete}
        disabled={submitting}
        className="w-full bg-gradient-to-r from-indigo-500 to-violet-500 text-white py-6 text-base font-semibold shadow-lg shadow-indigo-200 hover:shadow-xl hover:shadow-indigo-300 transition-all duration-200"
        size="lg"
      >
        {submitting ? (
          <span className="flex items-center gap-2">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Processing...
          </span>
        ) : totalDue > 0 ? (
          `Complete Booking - ${formatPrice(totalDue)}`
        ) : (
          "Complete Booking"
        )}
      </Button>
    </div>
  );
}
