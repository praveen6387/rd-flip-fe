import {
  ContactSection,
  GallerySection,
  Home2Section,
  PlansSection,
  ServicesSection,
} from "@/components/landing";
import LandingBand from "@/components/landing/_builder/LandingBand";
import LegacySectionRedirect from "@/components/landing/_builder/LegacySectionRedirect";
import SectionDivider from "@/components/landing/_builder/SectionDivider";
import { listPlans } from "@/lib/api/server/plans";

export default async function Home() {
  const { plans } = await listPlans();

  return (
    <main className="flex-1">
      <LegacySectionRedirect />
      <LandingBand>
        <Home2Section />
        <SectionDivider />
        <ServicesSection />
        <SectionDivider />
        <PlansSection plans={plans} />
        <SectionDivider />
        <GallerySection />
        <SectionDivider />
        <ContactSection />
      </LandingBand>
    </main>
  );
}
