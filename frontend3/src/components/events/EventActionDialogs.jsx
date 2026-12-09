import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { deleteEvent, updateEventStatus } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";

// Text shown in the confirmation popup for each action.
const TEXT = {
  publish: {
    title: "Publish this event?",
    description: "The public page goes live and people can start registering. The event needs an active ticket and a registration form with required name and email fields.",
    confirmLabel: "Publish event",
  },
  unpublish: {
    title: "Unpublish this event?",
    description: "The public page will stop working and no new registrations can be made. Existing registrations are kept.",
    confirmLabel: "Unpublish",
  },
  cancel: {
    title: "Cancel this event?",
    description: "A cancelled event can no longer be edited and its public page is hidden. Registration history is preserved.",
    confirmLabel: "Cancel event",
    destructive: true,
  },
  delete: {
    title: "Delete this event?",
    description: "This permanently removes the event. Events that already have registrations cannot be deleted; cancel them instead.",
    confirmLabel: "Delete event",
    destructive: true,
  },
};

const NEW_STATUS = { publish: "published", unpublish: "draft", cancel: "cancelled" };

/*
  One component that confirms and runs publish / unpublish / cancel / delete.
  `action` is { type, event } or null (closed).
  The backend's own error message is shown if it rejects the change.
*/
export default function EventActionDialogs({ action, onClose, onDone, onRequestAction }) {
  const [loading, setLoading] = useState(false);

  if (!action) return null;
  const text = TEXT[action.type];

  const handleConfirm = async () => {
    setLoading(true);
    try {
      if (action.type === "delete") {
        const data = await deleteEvent(action.event._id);
        toast.success(data.message || "Event deleted.");
      } else {
        const data = await updateEventStatus(action.event._id, NEW_STATUS[action.type]);
        toast.success(data.message || "Event updated.");
      }
      onClose();
      onDone?.(action);
    } catch (error) {
      const message = getErrorMessage(error);
      const refusedDelete = action.type === "delete" && error.response?.status === 409;
      toast.error(message, {
        duration: 8000,
        // Offer the suggested alternative straight away.
        action: refusedDelete && onRequestAction
          ? { label: "Cancel event", onClick: () => onRequestAction({ type: "cancel", event: action.event }) }
          : undefined,
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={text.title}
      description={`${action.event.name}: ${text.description}`}
      confirmLabel={text.confirmLabel}
      destructive={text.destructive}
      loading={loading}
      onConfirm={handleConfirm}
    />
  );
}
