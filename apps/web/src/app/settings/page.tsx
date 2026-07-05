"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { MfaEnrollPanel } from "@/components/MfaEnrollPanel";
import { MfaVerifyGate } from "@/components/MfaVerifyGate";
import { SignInPrompt } from "@/components/auth/SignInPrompt";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useAuthUser } from "@/hooks/use-auth-user";
import { api, type SettingsResponse } from "@/lib/api";
import { assertReadyForSensitiveAction } from "@/lib/mfa";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { requestBrowserLocation } from "@/lib/use-auto-location";

export default function SettingsPage() {
  const { user } = useAuthUser();
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [homeLat, setHomeLat] = useState("");
  const [homeLon, setHomeLon] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [detecting, setDetecting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await api.settings();
      setSettings(data);
      setHomeLat(String(data.home_lat));
      setHomeLon(String(data.home_lon));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function detectCurrentLocation() {
    setMessage(null);
    setError(null);
    setDetecting(true);
    try {
      await assertReadyForSensitiveAction();
      const { lat, lon } = await requestBrowserLocation();
      setHomeLat(String(lat));
      setHomeLon(String(lon));
      const data = await api.updateLocation(lat, lon);
      setSettings(data);
      localStorage.setItem("skyvault_geo_applied", "1");
      setMessage("Location updated from your device.");
    } catch (err) {
      const geoError = err as GeolocationPositionError;
      if (geoError?.code === 1) {
        setError(new Error("Location access was blocked. Allow it in your browser settings, then try again."));
      } else if (geoError?.code === 2 || geoError?.code === 3) {
        setError(new Error("Couldn't pin your location just now. Give it another go in a moment."));
      } else {
        setError(err);
      }
    } finally {
      setDetecting(false);
    }
  }

  async function saveLocation() {
    setMessage(null);
    setError(null);
    try {
      await assertReadyForSensitiveAction();
      const lat = Number(homeLat);
      const lon = Number(homeLon);
      if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        setError(new Error("Enter a valid latitude (-90 to 90) and longitude (-180 to 180)."));
        return;
      }
      const data = await api.updateLocation(lat, lon);
      setSettings(data);
      setMessage("Saved! We'll watch this patch of sky on the next update.");
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="page-shell text-white">
      <NavBar active="/settings" />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="text-3xl font-bold sm:text-4xl">Settings</h1>
        <p className="mt-3 text-sm leading-7 text-zinc-400 sm:text-base">
          Tell SkyVault where you live. We watch the sky in a box around that spot and show you
          every plane that passes through — simple as that.
        </p>
        <p className="mt-2 text-sm leading-7 text-zinc-500">
          {isSupabaseConfigured()
            ? "We try to detect your location automatically when you open the app. Sign in to save your own coordinates — each account keeps its own patch of sky."
            : "We try to detect your location automatically when you open the app. Your coordinates stay in this browser for now."}
        </p>

        {!user ? <SignInPrompt next="/settings" /> : null}
        {user ? (
          <p className="mt-4 text-sm text-zinc-500">
            Signed in as <span className="text-zinc-300">{user.email}</span>
          </p>
        ) : null}

        {user ? <MfaEnrollPanel /> : null}

        <section className="glass-card mt-8 rounded-3xl p-6 sm:p-8">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="mt-4 h-11 w-48 rounded-2xl" />
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          ) : user ? (
            <MfaVerifyGate>
              <LocationForm
                homeLat={homeLat}
                homeLon={homeLon}
                onLatChange={setHomeLat}
                onLonChange={setHomeLon}
                onDetect={detectCurrentLocation}
                onSave={saveLocation}
                detecting={detecting}
                message={message}
                error={error}
                onRetry={loadSettings}
                settings={settings}
              />
            </MfaVerifyGate>
          ) : (
            <LocationForm
              homeLat={homeLat}
              homeLon={homeLon}
              onLatChange={setHomeLat}
              onLonChange={setHomeLon}
              onDetect={detectCurrentLocation}
              onSave={saveLocation}
              detecting={detecting}
              message={message}
              error={error}
              onRetry={loadSettings}
              settings={settings}
              readOnly
            />
          )}
        </section>
      </main>
    </div>
  );
}

function LocationForm({
  homeLat,
  homeLon,
  onLatChange,
  onLonChange,
  onDetect,
  onSave,
  detecting,
  message,
  error,
  onRetry,
  settings,
  readOnly = false,
}: {
  homeLat: string;
  homeLon: string;
  onLatChange: (value: string) => void;
  onLonChange: (value: string) => void;
  onDetect: () => void;
  onSave: () => void;
  detecting: boolean;
  message: string | null;
  error: unknown;
  onRetry: () => void;
  settings: SettingsResponse | null;
  readOnly?: boolean;
}) {
  return (
    <>
      <h2 className="text-lg font-semibold text-white">Your location</h2>
      <p className="mt-2 text-sm leading-7 text-zinc-400">
        Your home coordinates define the search area. Planes outside that box won't show up on the
        live list — keeps things relevant to your area.
      </p>

      <button
        type="button"
        onClick={onDetect}
        disabled={detecting || readOnly}
        className="mt-5 flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/15 disabled:opacity-50"
      >
        {detecting ? <LoadingSpinner size="sm" label="Detecting" /> : null}
        {detecting ? "Finding you…" : "Use my current location"}
      </button>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Latitude</span>
          <input
            value={homeLat}
            onChange={(event) => onLatChange(event.target.value)}
            disabled={readOnly}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 disabled:opacity-60"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-zinc-300">Longitude</span>
          <input
            value={homeLon}
            onChange={(event) => onLonChange(event.target.value)}
            disabled={readOnly}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 disabled:opacity-60"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onSave}
        disabled={readOnly}
        className="mt-6 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
      >
        Save location
      </button>

      {readOnly ? (
        <p className="mt-3 text-sm text-zinc-500">Sign in above to enable saving.</p>
      ) : null}

      {message ? (
        <p className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200">
          {message}
        </p>
      ) : null}
      {error ? <ErrorBanner error={error} onRetry={onRetry} className="mt-4" /> : null}

      {settings ? (
        <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-300">
          <p className="font-semibold text-white">Area you're watching</p>
          <p className="mt-2">
            North–south: {settings.bbox_lamin.toFixed(2)} to {settings.bbox_lamax.toFixed(2)}
          </p>
          <p>
            East–west: {settings.bbox_lomin.toFixed(2)} to {settings.bbox_lomax.toFixed(2)}
          </p>
          <p className="mt-2">Checks for planes every {settings.poll_interval_sec} seconds</p>
        </div>
      ) : null}
    </>
  );
}
