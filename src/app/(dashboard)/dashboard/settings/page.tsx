"use client";

import { useCallback, useEffect, useState } from "react";
import { getSettings, updateSettings } from "@/app/actions/settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";

const SETTING_FIELDS = [
  { key: "business_name", label: "Business Name", type: "text" },
  { key: "primary_color", label: "Primary Color", type: "color" },
  { key: "accent_color", label: "Accent Color", type: "color" },
  { key: "buffer_minutes", label: "Buffer Between Appointments (min)", type: "number" },
  { key: "slot_interval", label: "Slot Interval (min)", type: "number" },
  { key: "contact_email", label: "Contact Email", type: "email" },
  { key: "contact_phone", label: "Contact Phone", type: "tel" },
  { key: "business_address", label: "Business Address", type: "text" },
];

export default function SettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSettings();
      setValues(data);
    } catch {
      setValues({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings(values);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // error handling
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-muted-foreground text-center py-8">Loading...</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Business Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {SETTING_FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>{field.label}</Label>
              <Input
                id={field.key}
                type={field.type}
                value={values[field.key] ?? ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
              />
            </div>
          ))}

          <div className="flex items-center gap-3 pt-4">
            <Button onClick={handleSave} disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </Button>
            {saved && (
              <span className="text-sm text-green-600">Settings saved successfully.</span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
