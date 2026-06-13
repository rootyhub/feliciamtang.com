"use client";

import { useEffect, useState } from "react";

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diffSec = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 60 * 60) return `${Math.round(diffSec / 60)}m ago`;
  if (diffSec < 60 * 60 * 24) return `${Math.round(diffSec / 3600)}h ago`;
  const days = Math.round(diffSec / (3600 * 24));
  if (days < 14) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DeployStamp() {
  const buildIso = process.env.NEXT_PUBLIC_BUILD_TIME;
  const [label, setLabel] = useState(() =>
    buildIso ? formatRelative(buildIso) : ""
  );

  // Refresh the relative label every minute so "5m ago" stays accurate
  useEffect(() => {
    if (!buildIso) return;
    const id = setInterval(() => setLabel(formatRelative(buildIso)), 60_000);
    return () => clearInterval(id);
  }, [buildIso]);

  if (!buildIso) return null;
  const absolute = new Date(buildIso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <span
      className="font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-[#6b6560]"
      title={`Built ${absolute}`}
    >
      <span className="text-green-600">●</span> last updated {label}
    </span>
  );
}
