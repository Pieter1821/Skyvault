"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type SettingsResponse } from "@/lib/api";

const GEO_APPLIED_KEY = "skyvault_geo_applied";

export type LocationStatus = "loading" | "ready" | "detecting" | "denied" | "unsupported" | "error";

export function requestBrowserLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        }),
      (error) => reject(error),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 300000,
      },
    );
  });
}

async function geolocationPermissionGranted(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return false;
  }
  try {
    const result = await navigator.permissions.query({ name: "geolocation" });
    return result.state === "granted";
  } catch {
    return false;
  }
}

function settingsToHome(settings: SettingsResponse) {
  return { lat: settings.home_lat, lng: settings.home_lon };
}

export function useAutoLocation() {
  const [home, setHome] = useState<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState<LocationStatus>("loading");
  const [message, setMessage] = useState<string | null>(null);

  const applyLocation = useCallback(async (options?: { force?: boolean }) => {
    setStatus("detecting");
    setMessage(null);

    try {
      const { lat, lon } = await requestBrowserLocation();
      const updated = await api.updateLocation(lat, lon);
      localStorage.setItem(GEO_APPLIED_KEY, "1");
      setHome(settingsToHome(updated));
      setStatus("ready");
      setMessage("Using your current location.");
      return updated;
    } catch (err) {
      const geoError = err as GeolocationPositionError;
      if (geoError?.code === 1) {
        setStatus("denied");
        setMessage("Location access was blocked. Allow it in your browser settings, then reload.");
      } else if (geoError?.code === 2 || geoError?.code === 3) {
        setStatus("error");
        setMessage("Could not get your location. Try again in a moment.");
      } else {
        setStatus("error");
        const apiErr = err as { status?: number; code?: string };
        if (apiErr?.status === 401 || apiErr?.code === "auth_required") {
          setMessage("Sign in to save your location — head to Settings or tap Sign in.");
        } else {
          setMessage(err instanceof Error ? err.message : "Could not update location.");
        }
      }

      if (!options?.force) {
        try {
          const settings = await api.settings();
          setHome(settingsToHome(settings));
        } catch {
          // Keep previous home if settings also fail.
        }
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (typeof navigator === "undefined") {
        setStatus("unsupported");
        return;
      }

      if (!navigator.geolocation) {
        setStatus("unsupported");
        setMessage("Your browser does not support location detection.");
        try {
          const settings = await api.settings();
          if (!cancelled) setHome(settingsToHome(settings));
        } catch {
          if (!cancelled) setStatus("error");
        }
        return;
      }

      try {
        const settings = await api.settings();
        if (cancelled) return;
        setHome(settingsToHome(settings));
        setStatus("ready");

        const alreadyApplied = localStorage.getItem(GEO_APPLIED_KEY) === "1";
        const permissionGranted = await geolocationPermissionGranted();
        const shouldDetect = !alreadyApplied || permissionGranted;

        if (shouldDetect) {
          await applyLocation();
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [applyLocation]);

  return { home, status, message, detectLocation: () => applyLocation({ force: true }) };
}
