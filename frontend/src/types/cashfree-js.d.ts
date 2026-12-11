// The package ships no types. Only the calls we use are declared.
declare module "@cashfreepayments/cashfree-js" {
	type CheckoutResult = { error?: { message: string } } | undefined;

	export function load(options: {
		mode: "sandbox" | "production";
	}): Promise<{
		checkout: (options: {
			paymentSessionId: string;
			redirectTarget?: "_self" | "_blank" | "_top" | "_modal";
		}) => Promise<CheckoutResult>;
	} | null>;
}
