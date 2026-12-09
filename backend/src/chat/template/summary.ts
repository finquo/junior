import { whatsappAdapter } from "../whatsapp";
import { bodyComponent, documentHeaderComponent } from "./components";

// Edit this text any time: only the PDF header and footer are fixed in the Meta template.
// Keep it on one line (Meta rejects line breaks inside a variable).
export const SUMMARY_MESSAGE =
	"Your session summary is attached. Open it to see how the class went.";

export const SummaryTemplate = async (
	number: string,
	document: { link: string; fileName: string },
	message = SUMMARY_MESSAGE,
) => {
	const threadId = await whatsappAdapter.openDM(number);

	await whatsappAdapter.sendTemplate(threadId, {
		name: "finquo_report",
		language: "en",
		components: [documentHeaderComponent(document), bodyComponent([message])],
	});
};
