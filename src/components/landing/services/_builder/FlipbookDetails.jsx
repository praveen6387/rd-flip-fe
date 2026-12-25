"use client";

import { useLandingTheme } from "@/lib/landing/ThemeProvider";
import AboutContent from "@/components/landing/about/_builder/Content";
import FeaturesContent from "@/components/landing/features/_builder/Content";
import HowItWorksContent from "@/components/landing/how-it-works/_builder/Content";

export default function FlipbookDetails() {
  const { isDark } = useLandingTheme();

  return (
    <div className="space-y-14">
      <AboutContent isDark={isDark} />
      <FeaturesContent isDark={isDark} />
      <HowItWorksContent isDark={isDark} />
    </div>
  );
}
