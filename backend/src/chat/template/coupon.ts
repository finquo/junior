import { whatsappAdapter } from "../whatsapp";
import { bodyComponent, documentHeaderComponent } from "./components";

/*
Template `finquo_coupon_file` (category Utility, language en), header type Document:

Hi {{1}}, thank you for using the coupon {{2}}!

Your {{3}} is attached to this message. Save it for later.
 */
export const CouponFileTemplate = async (
	number: string,
	{
		name,
		code,
	}: {
		name: string;
		code: string;
	},
	document: { link: string; fileName: string; title: string },
) => {
	const threadId = await whatsappAdapter.openDM(number);

	await whatsappAdapter.sendTemplate(threadId, {
		name: "finquo_coupon_file",
		language: "en",
		components: [
			documentHeaderComponent(document),
			bodyComponent([name, code, document.title]),
		],
	});
};
