import PageHeader from "@/components/common/PageHeader";
import ParticipantsPanel from "@/components/events/ParticipantsPanel";

export default function ParticipantsPage() {
  return (
    <>
      <PageHeader title="Participants" description="Everyone registered across your events. Search, filter, export and check people in." />
      <ParticipantsPanel />
    </>
  );
}
