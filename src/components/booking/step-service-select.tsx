"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getServices } from "@/app/actions/booking";
import type { Service, BookingState } from "@/types";

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

interface StepServiceSelectProps {
  selectedService: BookingState["selectedService"];
  onSelect: (service: Service) => void;
}

export function StepServiceSelect({ selectedService, onSelect }: StepServiceSelectProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getServices().then((data) => {
      setServices(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-xl bg-gray-100"
          />
        ))}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        No services are currently available.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Choose a Service</h2>
        <p className="mt-1 text-sm text-gray-500">Select the type of massage you would like.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {services.map((service) => {
          const isSelected = selectedService?.id === service.id;
          return (
            <Card
              key={service.id}
              className={cn(
                "cursor-pointer transition-all duration-200 hover:shadow-md",
                isSelected
                  ? "ring-2 ring-indigo-500 shadow-md shadow-indigo-100"
                  : "hover:ring-1 hover:ring-indigo-200"
              )}
              onClick={() => onSelect(service)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className={cn(isSelected && "text-indigo-600")}>
                    {service.name}
                  </CardTitle>
                  <span className="text-lg font-bold text-indigo-600">
                    {formatPrice(service.price)}
                  </span>
                </div>
                {service.category && (
                  <Badge variant="secondary" className="w-fit text-xs">
                    {service.category}
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                {service.description && (
                  <CardDescription className="mb-3">{service.description}</CardDescription>
                )}
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {formatDuration(service.durationMinutes)}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
