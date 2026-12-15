import { buildLoginLink } from "../email";
import { whatsappAdapter } from "../whatsapp";
import { bodyComponent } from "./components";

/**
Hi Rahul, thank you for your purchase!

We have received your payment of ₹4,999 for:
Stock Market Basics

Account Details:
Email: rahul@example.com | Password: ******** (Credentials have also been sent to your email.)

Start learning:
https://app.finquo.ai/login

Login to your Finquo Junior portal to see the full details.
 */

export const PurchaseTemplate = async (
	number: string,
	{
		name,
		amount,
		courses,
		credentials,
	}: {
		name: string;
		amount: string;
		courses: string[];
		credentials?: { email: string; password: string };
	},
) => {
	const threadId = await whatsappAdapter.openDM(number);
	const loginLink = buildLoginLink(credentials);

	const accountInfo = credentials
		? `Email: ${credentials.email} | Password: ${credentials.password} (Credentials have also been sent to your email.)`
		: "Added to your existing account. If you forgot the password, you can reset it from the portal.";

	await whatsappAdapter.sendTemplate(threadId, {
		name: "finquo_purchase_success",
		language: "en",
		components: [
			bodyComponent([name, amount, courses.join(", "), accountInfo, loginLink]),
		],
	});
};
