"use client";

import { useLandingTheme } from "@/lib/landing/ThemeProvider";
import AboutContent from "@/components/landing/about/_builder/Content";
import FeaturesContent from "@/components/landing/features/_builder/Content";
import HowItWorksContent from "@/components/landing/how-it-works/_builder/Content";
import SectionDivider from "@/components/landing/_builder/SectionDivider";

export default function FlipbookDetails() {
  const { isDark } = useLandingTheme();

  return (
    <div className="space-y-12">
      <AboutContent isDark={isDark} />
      <SectionDivider inset />
      <FeaturesContent isDark={isDark} />
      <SectionDivider inset />
      <HowItWorksContent isDark={isDark} />
    </div>
  );
}
