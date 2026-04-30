import { NextRequest, NextResponse } from "next/server";

const MAX_NOTE_LENGTH = 1000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;

const requestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = requestLog.get(ip) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  requestLog.set(ip, recent);
  return recent.length > RATE_LIMIT_MAX;
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const { note } = await request.json();

    if (!note || typeof note !== "string" || note.trim().length === 0) {
      return NextResponse.json(
        { error: "Note content is required" },
        { status: 400 }
      );
    }

    if (note.length > MAX_NOTE_LENGTH) {
      return NextResponse.json(
        { error: `Note must be ${MAX_NOTE_LENGTH} characters or less` },
        { status: 400 }
      );
    }

    console.log("=== NEW WEBSITE NOTE ===");
    console.log("To: feliciamtang@gmail.com");
    console.log("Subject: Website Notes");
    console.log("Content:", note.trim());
    console.log("Time:", new Date().toISOString());
    console.log("========================");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error processing note:", error);
    return NextResponse.json(
      { error: "Failed to process note" },
      { status: 500 }
    );
  }
}
