"use client";

import { ReactNode, useState } from "react";
import { Moon, Sun } from "lucide-react";
import DeployStamp from "./DeployStamp";

export default function HomeChrome({ children }: { children: ReactNode }) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  return (
    <div
      data-theme={isDarkMode ? "dark" : "light"}
      className={`min-h-screen overflow-x-hidden transition-colors duration-500 ${
        isDarkMode ? "bg-[#3d2a24]" : "bg-[#d8d4cf]"
      }`}
    >
      <div className="min-h-screen flex flex-col">
        <main className="flex-1 w-full px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 py-0">
          <div
            className={`w-full h-full min-h-screen max-w-[950px] mx-auto overflow-hidden flex flex-col transition-colors duration-500 ${
              isDarkMode ? "bg-[#1a2744]" : "bg-background"
            }`}
            style={{
              backgroundImage: isDarkMode
                ? "radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)"
                : "radial-gradient(circle, white 1px, transparent 1px)",
              backgroundSize: "8px 8px",
              borderLeft: "1px solid #a09890",
              borderRight: "1px solid #a09890",
              boxShadow: isDarkMode
                ? "inset 1px 0 0 0 #f5e6d0, inset -1px 0 0 0 #f5e6d0"
                : "inset 1px 0 0 0 white, inset -1px 0 0 0 white",
            }}
          >
            {/* Top stripe */}
            <div
              className="w-full h-4 flex-shrink-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, black 0px, black 8px, white 8px, white 16px)",
              }}
            />

            {/* Inner content */}
            <div className="flex-1 px-2 sm:px-4 md:px-6 lg:px-8 py-3 md:py-4 overflow-hidden">
              {children}

              {/* Theme + admin row */}
              <div className="mt-2 flex justify-between items-center gap-2">
                <DeployStamp />
                <button
                  onClick={() => setIsDarkMode((d) => !d)}
                  className="transition-colors hover:opacity-80"
                  aria-label="Toggle theme"
                >
                  {isDarkMode ? (
                    <Sun className="h-4 w-4 text-yellow-400" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Bottom stripe */}
            <div
              className="w-full h-4 flex-shrink-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, black 0px, black 8px, white 8px, white 16px)",
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
