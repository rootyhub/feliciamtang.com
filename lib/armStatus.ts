"use client";

import { useSyncExternalStore } from "react";

export type ArmStatusKind = "IDLE" | "GRASP" | "HOLDING";

export type ArmStatus = {
  kind: ArmStatusKind;
  catName: string | null; // populated when kind === "HOLDING"
};

const DEFAULT: ArmStatus = { kind: "IDLE", catName: null };
let currentStatus: ArmStatus = DEFAULT;
const listeners = new Set<() => void>();

export function setArmStatus(s: ArmStatus) {
  if (
    currentStatus.kind === s.kind &&
    currentStatus.catName === s.catName
  ) {
    return;
  }
  currentStatus = s;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): ArmStatus {
  return currentStatus;
}

function getServerSnapshot(): ArmStatus {
  return DEFAULT;
}

export function useArmStatus(): ArmStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
