import type { API_Returns } from "@/lib/api";

type SlotStatus = API_Returns["student"]["getSlots"][number]["status"];

export const slotLabel: Record<SlotStatus, string> = {
	scheduled: "Booked",
	request_reschedule: "Changing time",
	rescheduled: "New time",
	started: "Live now",
	attended: "Done",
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
