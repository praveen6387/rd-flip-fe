import ServicePage from "@/components/landing/services/_builder/ServicePage";
import FlipbookDetails from "@/components/landing/services/_builder/FlipbookDetails";

export const metadata = {
  title: "Flipbook | Nexpic",
  description:
    "How Nexpic flipbooks are created, shared with a QR code, and kept in the studio library.",
};

export default function FlipbookServicePage() {
  return (
    <ServicePage
      eyebrow="Flipbook"
      title="Digital flipbooks for every event"
      description="Create a page-turn book from event photos, add optional music, and share it with a QR code. The client opens it in the browser with no app."
    >
      <FlipbookDetails />
    </ServicePage>
  );
}
