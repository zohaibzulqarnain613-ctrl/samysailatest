import React from "react";
import { cn } from "@/lib/utils";

type MarqueeAnimationProps = {
  children: string;
  className?: string;
  direction?: "left" | "right";
  /** Speed in % of the track per second (same unit as the previous JS version). */
  baseVelocity: number;
};

// Pure-CSS marquee: runs on the compositor with zero JavaScript per frame.
// Same look and speed as the previous framer-motion version, which moved the
// track between -20% and -45% at |baseVelocity| % per second (its scroll-speed
// factor was configured to 0, so scrolling never changed the speed).
const MarqueeAnimation = React.memo(({
  children,
  className,
  direction = "left",
  baseVelocity = 10,
}: MarqueeAnimationProps) => {
  const speed = Math.max(Math.abs(baseVelocity), 0.1);
  const duration = 25 / speed; // 25% of the track per loop

  return (
    <div className="overflow-hidden w-full text-nowrap flex-nowrap flex relative">
      <div
        className={cn(
          "marquee-track font-bold uppercase text-2xl sm:text-3xl md:text-4xl lg:text-5xl flex flex-nowrap text-nowrap *:block *:me-4 sm:*:me-6 md:*:me-8 lg:*:me-10 will-change-transform",
          className
        )}
        style={{
          animationDuration: `${duration}s`,
          animationDirection: direction === "right" ? "reverse" : "normal",
        }}
      >
        <span>{children}</span>
        <span>{children}</span>
        <span>{children}</span>
        <span>{children}</span>
      </div>
    </div>
  );
});

MarqueeAnimation.displayName = "MarqueeAnimation";

export { MarqueeAnimation };
