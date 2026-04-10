"use client";

import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Service", number: 1 },
  { label: "Provider", number: 2 },
  { label: "Date & Time", number: 3 },
  { label: "Your Info", number: 4 },
  { label: "Payment", number: 5 },
] as const;

interface BookingProgressProps {
  currentStep: number;
}

export function BookingProgress({ currentStep }: BookingProgressProps) {
  return (
    <div className="w-full">
      {/* Progress bar */}
      <div className="relative mb-6">
        <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200">
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out"
            style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        <div className="relative flex justify-between">
          {STEPS.map((step) => {
            const isCompleted = currentStep > step.number;
            const isCurrent = currentStep === step.number;

            return (
              <div key={step.number} className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all duration-300",
                    isCompleted &&
                      "border-violet-500 bg-gradient-to-br from-indigo-500 to-violet-500 text-white",
                    isCurrent &&
                      "border-indigo-500 bg-white text-indigo-600 shadow-md shadow-indigo-200",
                    !isCompleted && !isCurrent && "border-gray-300 bg-white text-gray-400"
                  )}
                >
                  {isCompleted ? (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    step.number
                  )}
                </div>
                <span
                  className={cn(
                    "mt-2 text-xs font-medium transition-colors duration-300",
                    isCurrent && "text-indigo-600",
                    isCompleted && "text-violet-600",
                    !isCompleted && !isCurrent && "text-gray-400"
                  )}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
