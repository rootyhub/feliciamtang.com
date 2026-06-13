"use client";

import { useArmStatus } from "@/lib/armStatus";

export default function ArmStatusBadge() {
  const status = useArmStatus();
  const label =
    status.kind === "HOLDING" && status.catName
      ? `HOLDING ${status.catName.toUpperCase()}`
      : status.kind;
  return (
    <span className="text-[8px] sm:text-[10px] uppercase tracking-wide">
      STATUS: {label}
    </span>
  );
}
