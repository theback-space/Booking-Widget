// 5-Step Booking Wizard - Client Component
// Uses React useReducer for state management.
// Each step is a separate component (you'll need to build those for your UI).
//
// Steps:
// 1. Select Service -> shows active services with price/duration
// 2. Select Provider -> "Any Available" or specific provider
// 3. Select Date & Time -> calendar + available slot grid
// 4. Client Info -> name, email, phone, notes, optional gift card
// 5. Review & Pay -> summary, then Stripe Checkout redirect
//
// The sub-step components (StepServiceSelect, etc.) are UI-specific.
// Build them to match your existing site's design system.

"use client";

import { useReducer, useCallback } from "react";
import type { BookingState, BookingAction } from "@/types";

// Import your step components:
// import { StepServiceSelect } from "./step-service-select";
// import { StepProviderSelect } from "./step-provider-select";
// import { StepDateTimeSelect } from "./step-datetime-select";
// import { StepClientInfo } from "./step-client-info";
// import { StepPayment } from "./step-payment";

const initialState: BookingState = {
  step: 1,
  selectedService: null,
  selectedProvider: null,
  selectedDate: null,
  selectedTimeSlot: null,
  clientInfo: null,
  giftCardCode: null,
  giftCardBalance: null,
  giftCardId: null,
};

function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "SET_SERVICE":
      return {
        ...state,
        selectedService: action.payload,
        // Reset downstream selections when service changes
        selectedDate: null,
        selectedTimeSlot: null,
      };
    case "SET_PROVIDER":
      return {
        ...state,
        selectedProvider: action.payload,
        // Reset date/time when provider changes
        selectedDate: null,
        selectedTimeSlot: null,
      };
    case "SET_DATE":
      return { ...state, selectedDate: action.payload, selectedTimeSlot: null };
    case "SET_TIME_SLOT":
      return { ...state, selectedTimeSlot: action.payload };
    case "SET_CLIENT_INFO":
      return { ...state, clientInfo: action.payload };
    case "SET_GIFT_CARD":
      return {
        ...state,
        giftCardCode: action.payload.code,
        giftCardBalance: action.payload.balance,
        giftCardId: action.payload.id,
      };
    case "CLEAR_GIFT_CARD":
      return { ...state, giftCardCode: null, giftCardBalance: null, giftCardId: null };
    case "GO_TO_STEP":
      return { ...state, step: action.payload };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

function canProceed(state: BookingState): boolean {
  switch (state.step) {
    case 1:
      return state.selectedService !== null;
    case 2:
      return true; // Provider can be null ("Any Available")
    case 3:
      return state.selectedDate !== null && state.selectedTimeSlot !== null;
    case 4:
      return (
        state.clientInfo !== null &&
        state.clientInfo.firstName.trim() !== "" &&
        state.clientInfo.lastName.trim() !== "" &&
        state.clientInfo.email.trim() !== ""
      );
    case 5:
      return true;
    default:
      return false;
  }
}

export function BookingWizard() {
  const [state, dispatch] = useReducer(bookingReducer, initialState);

  const goNext = useCallback(() => {
    if (state.step < 5 && canProceed(state)) {
      dispatch({ type: "GO_TO_STEP", payload: (state.step + 1) as BookingState["step"] });
    }
  }, [state]);

  const goBack = useCallback(() => {
    if (state.step > 1) {
      dispatch({ type: "GO_TO_STEP", payload: (state.step - 1) as BookingState["step"] });
    }
  }, [state.step]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      {/* Progress indicator - build to match your design */}
      <div className="flex justify-between text-sm">
        {["Service", "Provider", "Date & Time", "Your Info", "Payment"].map((label, i) => (
          <div
            key={label}
            className={`flex items-center gap-2 ${
              i + 1 <= state.step ? "text-indigo-600 font-medium" : "text-gray-400"
            }`}
          >
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
              i + 1 < state.step
                ? "bg-indigo-600 text-white"
                : i + 1 === state.step
                  ? "border-2 border-indigo-600 text-indigo-600"
                  : "border border-gray-300"
            }`}>
              {i + 1 < state.step ? "✓" : i + 1}
            </span>
            <span className="hidden sm:inline">{label}</span>
          </div>
        ))}
      </div>

      {/* Step content - render your step components here */}
      <div className="min-h-[400px]">
        {state.step === 1 && (
          <div>
            {/* <StepServiceSelect
              selectedService={state.selectedService}
              onSelect={(service) => dispatch({ type: "SET_SERVICE", payload: service })}
            /> */}
            <p>Step 1: Service Selection (build your UI here)</p>
          </div>
        )}
        {state.step === 2 && <p>Step 2: Provider Selection</p>}
        {state.step === 3 && <p>Step 3: Date & Time Selection</p>}
        {state.step === 4 && <p>Step 4: Client Information</p>}
        {state.step === 5 && <p>Step 5: Review & Payment</p>}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between border-t pt-6">
        <button
          onClick={goBack}
          disabled={state.step === 1}
          className="text-gray-500 disabled:opacity-30"
        >
          ← Back
        </button>

        {state.step < 5 && (
          <button
            onClick={goNext}
            disabled={!canProceed(state)}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg disabled:opacity-50"
          >
            Continue →
          </button>
        )}
      </div>
    </div>
  );
}
