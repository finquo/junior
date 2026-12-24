type CreateOrderInput = {
	orderId: string;
	amount: number;
	currency: string;
	returnUrl: string;
	customer: { id: string; name: string; email: string; phoneNumber: string };
};

/** Sent to the frontend so the checkout SDK opens in the same mode as the API calls. */
export const cashfreeMode = (): "sandbox" | "production" =>
	process.env.ENVIRONMENT === "production" ? "production" : "sandbox";

const baseURL = () =>
	cashfreeMode() === "production"
		? "https://api.cashfree.com/pg"
		: "https://sandbox.cashfree.com/pg";

export const createCashfreeOrder = async (input: CreateOrderInput) => {
	const response = await fetch(`${baseURL()}/orders`, {
		method: "POST",
		headers: {
			"x-client-id": process.env.CASHFREE_APP_ID,
			"x-client-secret": process.env.CASHFREE_SECRET_KEY,
			"x-api-version": "2026-01-01",
			"content-type": "application/json",
		},
		body: JSON.stringify({
			order_id: input.orderId,
			order_amount: input.amount,
			order_currency: input.currency,
			customer_details: {
				customer_id: input.customer.id,
				customer_name: input.customer.name,
				customer_email: input.customer.email,
				customer_phone: input.customer.phoneNumber,
			},
			order_meta: { return_url: input.returnUrl },
		}),
	});

	if (!response.ok)
		throw new Error(
			`Cashfree create order failed (${response.status}): ${await response.text()}`,
		);

	const data = (await response.json()) as {
		cf_order_id: string | number;
		payment_session_id: string;
	};

	return {
		cfOrderId: String(data.cf_order_id),
		paymentSessionId: data.payment_session_id,
	};
};

/** An unpaid order keeps its session, so a payer who closed the checkout can reopen it. */
export const getCashfreeOrderSession = async (orderId: string) => {
	const response = await fetch(`${baseURL()}/orders/${orderId}`, {
		headers: {
			"x-client-id": process.env.CASHFREE_APP_ID,
			"x-client-secret": process.env.CASHFREE_SECRET_KEY,
			"x-api-version": "2026-01-01",
		},
	});

	if (!response.ok)
		throw new Error(
			`Cashfree get order failed (${response.status}): ${await response.text()}`,
		);

	const data = (await response.json()) as { payment_session_id: string };

	return data.payment_session_id;
};
