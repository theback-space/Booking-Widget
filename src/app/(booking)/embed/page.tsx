"use client";

import { useEffect, useRef } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";

export default function EmbedBookingPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Sync height with parent via postMessage for iframe embedding
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const height = entry.contentRect.height;
        window.parent.postMessage({ type: "booking-widget-resize", height }, "*");
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Send initial height
    const timeout = setTimeout(() => {
      if (containerRef.current) {
        window.parent.postMessage(
          { type: "booking-widget-resize", height: containerRef.current.scrollHeight },
          "*"
        );
      }
    }, 100);

    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div ref={containerRef} className="bg-transparent px-4 py-6">
      <BookingWizard />
    </div>
  );
}
