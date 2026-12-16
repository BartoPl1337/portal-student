"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  parsePreferences,
  preferencesChangedEvent,
  preferencesStorageKey,
} from "@/lib/preferences";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferencesChangedEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferencesChangedEvent, callback);
  };
}

function readTheme(): "light" | "dark" {
  try {
    return parsePreferences(localStorage.getItem(preferencesStorageKey)).light
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useSyncExternalStore<"light" | "dark">(
    subscribeTheme,
    readTheme,
    () => "dark",
  );

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg":
            theme === "light"
              ? "rgba(246, 251, 252, 0.94)"
              : "rgba(12, 32, 36, 0.94)",
          "--normal-text": theme === "light" ? "#10242b" : "#f7fbff",
          "--normal-border":
            theme === "light"
              ? "rgba(16, 36, 43, 0.16)"
              : "rgba(255, 255, 255, 0.22)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
