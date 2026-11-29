"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STALE_DAYS, type Snapshot } from "./types";

/** Shared workshop state from /api/state; optionally polls. */
export function useWorkshop(pollMs = 0) {
  const [data, setData] = useState<Snapshot | null>(null);
  const refresh = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setData((await res.json()) as Snapshot);
  }, []);
  useEffect(() => {
    void refresh();
    if (!pollMs) return;
    const t = window.setInterval(() => void refresh(), pollMs);
    return () => window.clearInterval(t);
  }, [refresh, pollMs]);
  return { data, refresh };
}

export function readLocal(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* per-viewer convenience only */
  }
}

/** A stored image as a JPEG data URL (to re-use a past capture, e.g. register an unknown object). */
export async function storedImageAsDataUrl(name: string): Promise<string> {
  const blob = await (await fetch(imageUrl(name))).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const CAMERA_PREF = "sorter.camera";

function readPref(): string {
  try {
    return localStorage.getItem(CAMERA_PREF) ?? "";
  } catch {
    return "";
  }
}

function writePref(id: string) {
  try {
    localStorage.setItem(CAMERA_PREF, id);
  } catch {
    /* preference is a convenience only */
  }
}

/** Live camera with a device picker; prefers the Logitech C922 on first run. */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async (id?: string): Promise<{ cams: MediaDeviceInfo[]; current: string } | null> => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't use the camera.");
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
      const current = stream.getVideoTracks()[0]?.getSettings().deviceId ?? "";
      setDevices(cams);
      setDeviceId(current);
      setError(null);
      return { cams, current };
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      if (id && name !== "NotAllowedError") return start();
      setError(name === "NotAllowedError" ? "Camera blocked. Allow access, then retry." : "No camera found.");
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = readPref();
      const first = await start(saved || undefined);
      if (!first || cancelled || saved) return;
      const preferred = first.cams.find((c) => /c922|logitech/i.test(c.label));
      if (preferred && preferred.deviceId !== first.current) await start(preferred.deviceId);
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [start]);

  const choose = useCallback(
    (id: string) => {
      writePref(id);
      void start(id);
    },
    [start],
  );

  return { videoRef, devices, deviceId, error, retry: () => start(deviceId || undefined), choose };
}

/** Current video frame as a JPEG data URL, at most `maxWidth` wide. */
export function grabJpeg(video: HTMLVideoElement, maxWidth = 768): string | null {
  const { videoWidth: w, videoHeight: h } = video;
  if (!w || !h) return null;
  const scale = Math.min(1, maxWidth / w);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

/** An image file (e.g. from a phone camera) resized to a JPEG data URL. */
export async function fileToJpeg(file: File, maxWidth = 768): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export const imageUrl = (name: string) => `/api/images/${name}`;

export const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const patchJson = (body: unknown): RequestInit => ({ ...postJson(body), method: "PATCH" });

export function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ago(ms: number, now = Date.now()) {
  const minutes = Math.floor((now - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export function isDue(lastCheckedAt: number | null, now = Date.now()) {
  return lastCheckedAt === null || now - lastCheckedAt > STALE_DAYS * 86_400_000;
}
