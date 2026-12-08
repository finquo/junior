import type { API_Returns } from "@/lib/api";

type SlotStatus = API_Returns["student"]["getSlots"][number]["status"];

export const slotLabel: Record<SlotStatus, string> = {
	scheduled: "Scheduled",
	request_reschedule: "Requested Reschedule",
	rescheduled: "Rescheduled",
	started: "Started",
	attended: "Attended",
};

/** Badge colour per slot status (design `Badge` variants). */
export const slotVariant: Record<
	SlotStatus,
	"main" | "violet" | "amber" | "teal"
> = {
	scheduled: "violet",
	request_reschedule: "amber",
	rescheduled: "amber",
	started: "teal",
	attended: "main",
};
