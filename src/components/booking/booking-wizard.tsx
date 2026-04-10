"use client";

import { useReducer, useCallback } from "react";
import { BookingProgress } from "./booking-progress";
import { StepServiceSelect } from "./step-service-select";
import { StepProviderSelect } from "./step-provider-select";
import { StepDateTimeSelect } from "./step-datetime-select";
import { StepClientInfo } from "./step-client-info";
import { StepPayment } from "./step-payment";
import { Button } from "@/components/ui/button";
import type { BookingState, BookingAction } from "@/types";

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
        // Reset downstream when service changes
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
      // Provider can be null ("Any Available") -- always allow
      return true;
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
      <BookingProgress currentStep={state.step} />

      <div className="min-h-[400px]">
        {state.step === 1 && (
          <StepServiceSelect
            selectedService={state.selectedService}
            onSelect={(service) => {
              dispatch({ type: "SET_SERVICE", payload: service });
            }}
          />
        )}

        {state.step === 2 && (
          <StepProviderSelect
            selectedProvider={state.selectedProvider}
            onSelect={(provider) => {
              dispatch({ type: "SET_PROVIDER", payload: provider });
            }}
          />
        )}

        {state.step === 3 && (
          <StepDateTimeSelect
            selectedService={state.selectedService}
            selectedProvider={state.selectedProvider}
            selectedDate={state.selectedDate}
            selectedTimeSlot={state.selectedTimeSlot}
            onSelectDate={(date) => dispatch({ type: "SET_DATE", payload: date })}
            onSelectTimeSlot={(slot) => dispatch({ type: "SET_TIME_SLOT", payload: slot })}
          />
        )}

        {state.step === 4 && (
          <StepClientInfo
            clientInfo={state.clientInfo}
            giftCardCode={state.giftCardCode}
            giftCardBalance={state.giftCardBalance}
            onChange={(info) => dispatch({ type: "SET_CLIENT_INFO", payload: info })}
            dispatch={dispatch}
          />
        )}

        {state.step === 5 && <StepPayment state={state} />}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between border-t pt-6">
        <Button
          variant="ghost"
          onClick={goBack}
          disabled={state.step === 1}
          className="text-gray-500"
        >
          <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </Button>

        {state.step < 5 && (
          <Button
            onClick={goNext}
            disabled={!canProceed(state)}
            className="bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-200 hover:shadow-lg hover:shadow-indigo-300 transition-all duration-200"
          >
            Continue
            <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        )}
      </div>
    </div>
  );
}
