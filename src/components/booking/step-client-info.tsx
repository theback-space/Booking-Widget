"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { validateGiftCard } from "@/app/actions/booking";
import type { BookingState, BookingAction } from "@/types";

interface StepClientInfoProps {
  clientInfo: BookingState["clientInfo"];
  giftCardCode: BookingState["giftCardCode"];
  giftCardBalance: BookingState["giftCardBalance"];
  onChange: (info: BookingState["clientInfo"]) => void;
  dispatch: React.Dispatch<BookingAction>;
}

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function StepClientInfo({
  clientInfo,
  giftCardCode,
  giftCardBalance,
  onChange,
  dispatch,
}: StepClientInfoProps) {
  const [form, setForm] = useState({
    firstName: clientInfo?.firstName ?? "",
    lastName: clientInfo?.lastName ?? "",
    email: clientInfo?.email ?? "",
    phone: clientInfo?.phone ?? "",
    notes: clientInfo?.notes ?? "",
  });

  const [giftInput, setGiftInput] = useState(giftCardCode ?? "");
  const [giftError, setGiftError] = useState<string | null>(null);
  const [giftLoading, setGiftLoading] = useState(false);

  const updateField = (field: string, value: string) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    onChange(updated);
  };

  const handleApplyGiftCard = async () => {
    if (!giftInput.trim()) return;
    setGiftLoading(true);
    setGiftError(null);

    const result = await validateGiftCard(giftInput.trim());

    if (result.valid && result.id && result.balance && result.code) {
      dispatch({
        type: "SET_GIFT_CARD",
        payload: { code: result.code, balance: result.balance, id: result.id },
      });
      setGiftError(null);
    } else {
      setGiftError(result.error ?? "Invalid gift card");
    }
    setGiftLoading(false);
  };

  const handleClearGiftCard = () => {
    dispatch({ type: "CLEAR_GIFT_CARD" });
    setGiftInput("");
    setGiftError(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Your Information</h2>
        <p className="mt-1 text-sm text-gray-500">Tell us a bit about yourself so we can confirm your booking.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firstName">
            First Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="firstName"
            placeholder="Jane"
            value={form.firstName}
            onChange={(e) => updateField("firstName", e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">
            Last Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="lastName"
            placeholder="Doe"
            value={form.lastName}
            onChange={(e) => updateField("lastName", e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">
            Email <span className="text-red-500">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="jane@example.com"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="(555) 123-4567"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea
          id="notes"
          placeholder="Any special requests, health concerns, or preferences..."
          value={form.notes}
          onChange={(e) => updateField("notes", e.target.value)}
          rows={3}
        />
      </div>

      {/* Gift Card Section */}
      <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3">
        <Label className="text-sm font-medium">Have a gift card?</Label>

        {giftCardCode && giftCardBalance !== null ? (
          <div className="flex items-center justify-between rounded-lg bg-green-50 border border-green-200 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-green-800">
                Gift card applied: {giftCardCode}
              </p>
              <p className="text-xs text-green-600">
                Balance: {formatPrice(giftCardBalance)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearGiftCard}
              className="text-green-700 hover:text-red-600"
            >
              Remove
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              placeholder="Enter gift card code"
              value={giftInput}
              onChange={(e) => setGiftInput(e.target.value.toUpperCase())}
              className="flex-1"
            />
            <Button
              onClick={handleApplyGiftCard}
              disabled={giftLoading || !giftInput.trim()}
              variant="outline"
              className="shrink-0"
            >
              {giftLoading ? "Checking..." : "Apply"}
            </Button>
          </div>
        )}

        {giftError && <p className="text-xs text-red-600">{giftError}</p>}
      </div>
    </div>
  );
}
