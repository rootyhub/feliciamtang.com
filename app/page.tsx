import HorseOracle from "@/components/HorseOracle";
import HeroSection from "@/components/HeroSection";
import MyPages from "@/components/MyPages";
import BookshelfSection from "@/components/BookshelfSection";
import RobotArmSceneLoader from "@/components/RobotArmSceneLoader";
import ArmStatusBadge from "@/components/ArmStatusBadge";
import HomeChrome from "@/components/HomeChrome";
import HabitgotchiTracker from "@/components/HabitgotchiTracker";

export default function Home() {
  return (
    <HomeChrome>
      {/* Header — horse turns into oracle after 1s */}
      <div className="mb-2 md:mb-3 flex justify-center">
        <HorseOracle />
      </div>

      {/* Thin divider — separate square and rectangle */}
      <div className="mb-3 md:mb-4 flex items-stretch gap-1">
        <div className="w-4 bg-card divider-box flex items-center justify-center flex-shrink-0 border-3d">
          <span className="text-[6px] sm:text-[8px]">•</span>
        </div>
        <div className="flex-1 px-2 py-0.5 bg-card divider-box flex items-center border-3d" />
      </div>

      {/* TOP ROW: My Pages + About (original two-column layout) */}
      <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-3 md:gap-4 overflow-hidden mb-3 md:mb-4">
        {/* About — first on mobile (order-1), second on desktop (order-2) */}
        <div className="order-1 md:order-2 bg-card outer-card-bg p-2 sm:p-3 overflow-hidden border-3d">
          <div className="w-full min-w-0 overflow-hidden flex flex-col">
            <div className="flex items-stretch gap-1 mb-2">
              <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
                <span className="text-[6px] sm:text-[8px]">•</span>
              </div>
              <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center border-3d">
                <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide">
                  ABOUT
                </span>
              </div>
            </div>
            <HeroSection />
          </div>
        </div>

        {/* My Pages — second on mobile (order-2), first on desktop (order-1) */}
        <div className="order-2 md:order-1 bg-card outer-card-bg p-2 sm:p-3 overflow-hidden border-3d">
          <MyPages />
        </div>
      </div>

      {/* Fig. 1 — Robot Arm */}
      <section className="mb-3 md:mb-4 bg-card outer-card-bg p-2 sm:p-3 overflow-hidden border-3d">
        <div className="flex items-stretch gap-1 mb-2">
          <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
            <span className="text-[6px] sm:text-[8px]">•</span>
          </div>
          <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center justify-between border-3d">
            <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide">
              Catch my kittens!
            </span>
            <ArmStatusBadge />
          </div>
        </div>
        <p className="text-[10px] sm:text-xs text-[#3a3632] mb-2 leading-snug">
          Featuring Mr. Miyuki, Sergeant Seasame, Cloud, and Dumpling
        </p>
        <RobotArmSceneLoader />
      </section>

      {/* Habitgotchi tracker — weekly totals sent by the star pet */}
      <section className="mb-3 md:mb-4 bg-card outer-card-bg p-2 sm:p-3 overflow-hidden border-3d">
        <div className="flex items-stretch gap-1 mb-2">
          <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
            <span className="text-[6px] sm:text-[8px]">•</span>
          </div>
          <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center border-3d">
            <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide">
              Habitgotchi tracker
            </span>
          </div>
        </div>
        <HabitgotchiTracker />
      </section>

      {/* Fig. 2 — Bookshelf */}
      <section className="mb-3 md:mb-4 bg-card outer-card-bg p-2 sm:p-3 overflow-hidden border-3d">
        <div className="flex items-stretch gap-1 mb-2">
          <div className="w-4 bg-muted inner-card-grey-muted flex items-center justify-center flex-shrink-0 border-3d">
            <span className="text-[6px] sm:text-[8px]">•</span>
          </div>
          <div className="flex-1 px-2 py-0.5 bg-muted inner-card-grey-muted flex items-center border-3d">
            <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide">
              READINGS
            </span>
          </div>
        </div>
        <BookshelfSection />
      </section>

      {/* Bottom thin divider */}
      <div className="mt-3 md:mt-4 flex items-stretch gap-1">
        <div className="w-4 bg-card divider-box flex items-center justify-center flex-shrink-0 border-3d">
          <span className="text-[6px] sm:text-[8px]">•</span>
        </div>
        <div className="flex-1 px-2 py-0.5 bg-card divider-box flex items-center border-3d" />
      </div>
    </HomeChrome>
  );
}
