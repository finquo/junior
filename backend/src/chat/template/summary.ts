import { formatSlotTime } from "../notify";
import { whatsappAdapter } from "../whatsapp";
import { bodyComponent, documentHeaderComponent } from "./components";

// Edit the text here any time: only the PDF header and the title and footer are fixed in the Meta template.
// It must stay one line (Meta rejects line breaks inside a variable), so parts are joined with " | ".
export const buildSummaryMessage = ({
	name,
	sessionNumber,
	totalSessions,
	topic,
	startTime,
	mentor,
	nextTopic,
	reportLink,
}: {
	name: string;
	sessionNumber?: number;
	totalSessions?: number;
	topic: string;
	startTime: Date;
	mentor: string;
	nextTopic?: string;
	/** Set for the link template, leave out when the PDF is attached. */
	reportLink?: string;
}) => {
	const session = sessionNumber
		? `Session ${sessionNumber}${totalSessions ? ` of ${totalSessions}` : ""}`
		: "the session";

	const parts = [
		`Hello 👋 ${name} completed ${session} today.`,
		`🎯 Topic: ${topic}`,
		`📅 ${formatSlotTime(startTime)} (IST)`,
		`👨‍🏫 Mentor: ${mentor}`,
	];

	if (nextTopic) parts.push(`🔜 Next: ${nextTopic}`);

	parts.push(
		reportLink
			? `📎 Detailed session report: ${reportLink}`
			: "📎 Detailed session report attached.",
	);

	return parts.join("\n\n");
};

// Simple version of buildSummaryMessage. Takes the same input so the two can be swapped in one place.
export const buildSimpleSummaryMessage = ({
	name,
	reportLink,
}: Parameters<typeof buildSummaryMessage>[0]) => {
	const message = `Hi ${name}, your child's session summary is attached. Open it to see how the class went.`;

	return reportLink ? `${message} ${reportLink}` : message;
};

export const SummaryTemplate = async (
	number: string,
	document: { link: string; fileName: string },
	message: string,
) => {
	const threadId = await whatsappAdapter.openDM(number);

	await whatsappAdapter.sendTemplate(threadId, {
		name: "finquo_report",
		language: "en",
		components: [documentHeaderComponent(document), bodyComponent([message])],
	});
};
