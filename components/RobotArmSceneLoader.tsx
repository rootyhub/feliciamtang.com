"use client";

import dynamic from "next/dynamic";

const RobotArmScene = dynamic(() => import("./RobotArmScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] sm:h-[600px] border-2 border-[#3a2e22] bg-[#e8dfc8] flex items-center justify-center font-mono text-xs text-[#5a4a3a] uppercase tracking-widest">
      [ booting apparatus... ]
    </div>
  ),
});

export default function RobotArmSceneLoader() {
  return <RobotArmScene />;
}
