"use client";

import Image from "next/image";

export default function HorseOracle() {
  return (
    <div className="flex justify-center">
      <div
        className="relative h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48 flex-shrink-0"
        style={{ filter: "drop-shadow(0 8px 12px rgba(0, 0, 0, 0.3))" }}
      >
        <Image
          src="/images/profile/horse.png"
          alt="Horse Portrait"
          fill
          className="object-contain"
          sizes="(max-width: 640px) 128px, (max-width: 768px) 160px, 192px"
          priority
        />
      </div>
    </div>
  );
}
