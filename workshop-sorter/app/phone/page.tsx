"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate, formatTime, imageUrl, useWorkshop } from "../../lib/client";
import type { Alert } from "../../lib/types";
import { AlertIcon, BotIcon, TrashIcon } from "../icons";
import TopBar from "../top-bar";

function dayLabel(ms: number) {
  const d = new Date(ms);
  const today = new Date();
  return d.toDateString() === today.toDateString() ? "Today" : formatDate(ms);
}

export default function PhonePage() {
  const { data, refresh } = useWorkshop(2000);
  const [banner, setBanner] = useState<Alert | null>(null);
  const [clock, setClock] = useState("");
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const known = useRef<string | null | undefined>(undefined);
  const chatRef = useRef<HTMLDivElement>(null);
  const alerts = data?.alerts ?? [];

  useEffect(() => {
    if (!data) return;
    const latest = data.alerts[data.alerts.length - 1];
    if (known.current !== undefined && latest && latest.id !== known.current) setBanner(latest);
    else if (!latest) setBanner(null);
    known.current = latest?.id ?? null;
  }, [data]);

  useEffect(() => {
    const tick = () => setClock(formatTime(Date.now()));
    tick();
    const t = window.setInterval(tick, 30_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [alerts.length]);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 4500);
    return () => window.clearTimeout(t);
  }, [banner]);

  async function clearLog() {
    if (clearing || !alerts.length) return;
    if (!window.confirm("Clear all manager alerts? This removes the log on every device.")) return;
    setClearing(true);
    setClearError(null);
    try {
      const res = await fetch("/api/alerts", { method: "DELETE" });
      if (!res.ok) throw new Error("Clear failed");
      setBanner(null);
      await refresh();
    } catch {
      setClearError("Couldn't clear the log. Please try again.");
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="app phone-page">
      <TopBar data={data} />
      <main className="phone-stage">
        <div className="phone">
          <div className="phone-screen">
            <div className="status-bar" aria-hidden="true">
              <span>{clock}</span>
            </div>

            {banner && (
              <div className="banner" role="status">
                <span className="banner-icon">
                  <BotIcon size={18} />
                </span>
                <span>
                  <b>Workshop · now</b>
                  Unknown object: {banner.observed}
                </span>
              </div>
            )}

            <header className="chat-head">
              <span className="avatar">
                <BotIcon size={20} />
              </span>
              <span>
                <b>Workshop Bot</b>
                <small>Station alerts</small>
              </span>
              <button
                className="link-btn danger clear-log"
                onClick={() => void clearLog()}
                disabled={clearing || !alerts.length}
              >
                <TrashIcon size={16} />
                {clearing ? "Clearing…" : "Clear log"}
              </button>
            </header>

            {clearError && (
              <p className="clear-log-error err-line" role="alert">
                {clearError}
              </p>
            )}

            <div className="chat" ref={chatRef} aria-live="polite">
              {alerts.length === 0 && <p className="day">No alerts yet</p>}
              {alerts.map((a, i) => {
                const newDay = i === 0 || dayLabel(alerts[i - 1].at) !== dayLabel(a.at);
                return (
                  <div key={a.id}>
                    {newDay && <p className="day">{dayLabel(a.at)}</p>}
                    <article className="msg">
                      <img src={imageUrl(a.image)} alt={`Unknown object: ${a.observed}`} />
                      <p className="msg-title">
                        <AlertIcon size={16} />
                        Unknown object
                      </p>
                      <p>
                        Looks like <b>{a.observed}</b>
                      </p>
                      <p className="msg-detail">{a.details}</p>
                      <p className="msg-meta">
                        {a.station} · {formatTime(a.at)}
                      </p>
                    </article>
                  </div>
                );
              })}
            </div>

            <div className="composer" aria-hidden="true">
              <span>Message</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
