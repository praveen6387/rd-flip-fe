import ServicePage from "@/components/landing/services/_builder/ServicePage";
import PhotoSelectionDetails from "@/components/landing/services/_builder/PhotoSelectionDetails";

export const metadata = {
  title: "Photo Selection | Nexpic",
  description:
    "How studios upload event photos, set selection rules, share a private code, and collect the client’s final photo list.",
};

export default function PhotoSelectionServicePage() {
  return (
    <ServicePage
      eyebrow="Photo Selection"
      title="Private photo selection for clients"
      description="Upload the event photos, set how many photos the client can pick, and share a private link with an access code. The client hearts photos, then confirms the final list for the studio."
    >
      <PhotoSelectionDetails />
    </ServicePage>
  );
}
