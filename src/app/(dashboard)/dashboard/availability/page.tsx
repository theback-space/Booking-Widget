"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Calendar } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

type TimeBlock = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

type Override = {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  isBlocked: boolean;
  reason: string | null;
};

export default function AvailabilityPage() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [loading, setLoading] = useState(true);

  // New block form
  const [newDay, setNewDay] = useState("1");
  const [newStart, setNewStart] = useState("09:00");
  const [newEnd, setNewEnd] = useState("17:00");

  // Override form
  const [overrideDate, setOverrideDate] = useState("");
  const [overrideStart, setOverrideStart] = useState("");
  const [overrideEnd, setOverrideEnd] = useState("");
  const [overrideBlocked, setOverrideBlocked] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [blocksRes, overridesRes] = await Promise.all([
        fetch("/api/availability"),
        fetch("/api/availability/overrides"),
      ]);
      if (blocksRes.ok) setBlocks(await blocksRes.json());
      if (overridesRes.ok) setOverrides(await overridesRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function addBlock() {
    await fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dayOfWeek: parseInt(newDay),
        startTime: newStart,
        endTime: newEnd,
      }),
    });
    fetchData();
  }

  async function removeBlock(id: string) {
    await fetch(`/api/availability/${id}`, { method: "DELETE" });
    fetchData();
  }

  async function addOverride() {
    await fetch("/api/availability/overrides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: overrideDate,
        startTime: overrideBlocked ? null : overrideStart,
        endTime: overrideBlocked ? null : overrideEnd,
        isBlocked: overrideBlocked,
        reason: overrideReason || null,
      }),
    });
    setOverrideDate("");
    setOverrideStart("");
    setOverrideEnd("");
    setOverrideBlocked(false);
    setOverrideReason("");
    fetchData();
  }

  async function removeOverride(id: string) {
    await fetch(`/api/availability/overrides/${id}`, { method: "DELETE" });
    fetchData();
  }

  if (loading) {
    return <p className="text-muted-foreground text-center py-8">Loading...</p>;
  }

  // Group blocks by day
  const blocksByDay = DAYS.map((_, i) =>
    blocks.filter((b) => b.dayOfWeek === i)
  );

  return (
    <div className="space-y-6">
      {/* Weekly Schedule */}
      <Card>
        <CardHeader>
          <CardTitle>Weekly Schedule</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {DAYS.map((day, dayIndex) => (
            <div key={day} className="flex items-start gap-4">
              <div className="w-28 pt-1 text-sm font-medium">{day}</div>
              <div className="flex flex-1 flex-wrap gap-2">
                {blocksByDay[dayIndex].length === 0 ? (
                  <span className="text-sm text-muted-foreground pt-1">No hours set</span>
                ) : (
                  blocksByDay[dayIndex].map((block) => (
                    <Badge key={block.id} variant="secondary" className="gap-1 py-1">
                      {block.startTime} - {block.endTime}
                      <button
                        onClick={() => removeBlock(block.id)}
                        className="ml-1 rounded-full hover:bg-muted-foreground/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))
                )}
              </div>
            </div>
          ))}

          <Separator />

          {/* Add new block */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <Label>Day</Label>
              <Select value={newDay} onValueChange={setNewDay}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map((day, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Start</Label>
              <Input
                type="time"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="w-[130px]"
              />
            </div>
            <div className="space-y-1">
              <Label>End</Label>
              <Input
                type="time"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="w-[130px]"
              />
            </div>
            <Button onClick={addBlock} size="sm">
              <Plus className="mr-1 h-4 w-4" />
              Add Block
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Date Overrides */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Date Overrides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {overrides.length > 0 && (
            <div className="space-y-2">
              {overrides.map((override) => (
                <div
                  key={override.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="text-sm">
                    <span className="font-medium">{override.date}</span>
                    {override.isBlocked ? (
                      <Badge variant="destructive" className="ml-2">Blocked</Badge>
                    ) : (
                      <span className="ml-2 text-muted-foreground">
                        {override.startTime} - {override.endTime}
                      </span>
                    )}
                    {override.reason && (
                      <span className="ml-2 text-muted-foreground">({override.reason})</span>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeOverride(override.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <Label>Date</Label>
              <Input
                type="date"
                value={overrideDate}
                onChange={(e) => setOverrideDate(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="blocked"
                checked={overrideBlocked}
                onChange={(e) => setOverrideBlocked(e.target.checked)}
              />
              <Label htmlFor="blocked">Block entire day</Label>
            </div>
            {!overrideBlocked && (
              <>
                <div className="space-y-1">
                  <Label>Start</Label>
                  <Input
                    type="time"
                    value={overrideStart}
                    onChange={(e) => setOverrideStart(e.target.value)}
                    className="w-[130px]"
                  />
                </div>
                <div className="space-y-1">
                  <Label>End</Label>
                  <Input
                    type="time"
                    value={overrideEnd}
                    onChange={(e) => setOverrideEnd(e.target.value)}
                    className="w-[130px]"
                  />
                </div>
              </>
            )}
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Optional"
                className="w-[160px]"
              />
            </div>
            <Button onClick={addOverride} size="sm" disabled={!overrideDate}>
              <Plus className="mr-1 h-4 w-4" />
              Add Override
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
