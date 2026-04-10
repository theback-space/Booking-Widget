"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getProviders } from "@/app/actions/booking";
import type { Provider, BookingState } from "@/types";

interface StepProviderSelectProps {
  selectedProvider: BookingState["selectedProvider"];
  onSelect: (provider: Provider | null) => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function parseSpecialties(specialties: string | null): string[] {
  if (!specialties) return [];
  try {
    return JSON.parse(specialties);
  } catch {
    return [];
  }
}

export function StepProviderSelect({ selectedProvider, onSelect }: StepProviderSelectProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProviders().then((data) => {
      setProviders(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Choose a Provider</h2>
        <p className="mt-1 text-sm text-gray-500">
          Select your preferred massage therapist, or let us match you.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Any Available option */}
        <Card
          className={cn(
            "cursor-pointer transition-all duration-200 hover:shadow-md",
            selectedProvider === null
              ? "ring-2 ring-indigo-500 shadow-md shadow-indigo-100"
              : "hover:ring-1 hover:ring-indigo-200"
          )}
          onClick={() => onSelect(null)}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100">
                <svg
                  className="h-6 w-6 text-indigo-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <div>
                <CardTitle>Any Available</CardTitle>
                <CardDescription>We will match you with the best available therapist</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Provider cards */}
        {providers.map((provider) => {
          const isSelected = selectedProvider?.id === provider.id;
          const specialties = parseSpecialties(provider.specialties);

          return (
            <Card
              key={provider.id}
              className={cn(
                "cursor-pointer transition-all duration-200 hover:shadow-md",
                isSelected
                  ? "ring-2 ring-indigo-500 shadow-md shadow-indigo-100"
                  : "hover:ring-1 hover:ring-indigo-200"
              )}
              onClick={() => onSelect(provider)}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={provider.avatarUrl ?? undefined} alt={provider.displayName} />
                    <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-violet-400 text-white text-sm font-semibold">
                      {getInitials(provider.displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <CardTitle className={cn(isSelected && "text-indigo-600")}>
                    {provider.displayName}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {provider.bio && (
                  <p className="text-sm text-gray-600 line-clamp-2">{provider.bio}</p>
                )}
                {specialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {specialties.map((s) => (
                      <Badge
                        key={s}
                        variant="secondary"
                        className="bg-indigo-50 text-indigo-700 text-xs"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
