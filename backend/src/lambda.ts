import { handleSlotReminder, type SlotReminderEvent } from "./event";
import { handleMediaEvent, type S3Event } from "./event/media";
import {
	handleMediaPipelineEvent,
	type MediaPipelineEvent,
} from "./event/pipeline";

export const handler = async (
	event: SlotReminderEvent | MediaPipelineEvent | S3Event,
) => {
	if ("Records" in event) {
		return handleMediaEvent(event);
	}

	switch (event.type) {
		case "slot-reminder":
			return handleSlotReminder(event);
		case "media-transcribe-chunks":
		case "media-summarize-chunks":
		case "media-summarize-all":
		case "media-run-all":
			return handleMediaPipelineEvent(event);
		default:
			console.error("[event] unknown event type", event);
	}
};
