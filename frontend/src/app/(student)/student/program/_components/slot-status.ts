import type { API_Returns } from "@/lib/api";

type SlotStatus = API_Returns["student"]["getSlots"][number]["status"];

export const slotLabel: Record<SlotStatus, string> = {
	scheduled: "Booked",
	request_reschedule: "Changing time",
	rescheduled: "New time",
	started: "Live now",
	attended: "Done",
};

export const slotVariant: Record<
	SlotStatus,
	| "default"
	| "secondary"
	| "destructive"
	| "outline"
	| "success"
	| "warning"
	| "info"
> = {
	scheduled: "info",
	request_reschedule: "warning",
	rescheduled: "warning",
	started: "success",
	attended: "default",
};
