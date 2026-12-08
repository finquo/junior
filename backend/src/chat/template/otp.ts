import { whatsappAdapter } from "../whatsapp";
import { bodyComponent } from "./components";

export const OtpTemplate = async (number: string, code: string) => {
	const threadId = await whatsappAdapter.openDM(number);

	await whatsappAdapter.sendTemplate(threadId, {
		name: "finquo_otp",
		language: "en",
		components: [
			bodyComponent([code]),
			{
				type: "button",
				sub_type: "url",
				index: 0,
				parameters: [{ type: "text", text: code }],
			},
		],
	});
};
