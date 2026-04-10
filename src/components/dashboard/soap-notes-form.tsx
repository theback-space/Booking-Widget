"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { upsertSessionNotes } from "@/app/actions/session-notes";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface SoapNotesFormProps {
  appointmentId: string;
  initialData?: {
    subjective?: string | null;
    objective?: string | null;
    assessment?: string | null;
    plan?: string | null;
  } | null;
}

const FIELDS = [
  { key: "subjective" as const, label: "Subjective", placeholder: "Patient's complaints, symptoms, history..." },
  { key: "objective" as const, label: "Objective", placeholder: "Observable and measurable findings..." },
  { key: "assessment" as const, label: "Assessment", placeholder: "Diagnosis, clinical impression..." },
  { key: "plan" as const, label: "Plan", placeholder: "Treatment plan, recommendations, follow-up..." },
];

export function SoapNotesForm({ appointmentId, initialData }: SoapNotesFormProps) {
  const [values, setValues] = useState({
    subjective: initialData?.subjective ?? "",
    objective: initialData?.objective ?? "",
    assessment: initialData?.assessment ?? "",
    plan: initialData?.plan ?? "",
  });

  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const save = useCallback(
    async (data: typeof values) => {
      setSaveStatus("saving");
      try {
        await upsertSessionNotes(appointmentId, data);
        if (isMountedRef.current) setSaveStatus("saved");
      } catch {
        if (isMountedRef.current) setSaveStatus("idle");
      }
    },
    [appointmentId]
  );

  function handleChange(field: keyof typeof values, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setSaveStatus("idle");

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => save(next), 1000);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">SOAP Notes</h3>
        <span className="text-sm text-muted-foreground">
          {saveStatus === "saving" && "Saving..."}
          {saveStatus === "saved" && "Saved"}
        </span>
      </div>

      {FIELDS.map((field) => (
        <div key={field.key} className="space-y-2">
          <Label htmlFor={field.key}>{field.label}</Label>
          <Textarea
            id={field.key}
            placeholder={field.placeholder}
            rows={3}
            value={values[field.key]}
            onChange={(e) => handleChange(field.key, e.target.value)}
          />
        </div>
      ))}
    </div>
  );
}
