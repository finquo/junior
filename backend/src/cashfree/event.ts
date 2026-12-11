type CashfreePayment = {
	order: {
		order_id: string;
		order_amount: number;
		order_currency: string;
	};
	payment: {
		cf_payment_id: string | number;
		payment_status: string;
		payment_amount: number;
		payment_currency: string;
		payment_time: string;
		payment_group: string;
		bank_reference?: string;
	};
	customer_details: {
		customer_name?: string;
		customer_email?: string;
		customer_phone?: string;
	};
};

// The docs name the success event both PAYMENT_SUCCESS_WEBHOOK and PAYMENT_SUCCESS.
export type CashfreeEvents = {
	PAYMENT_SUCCESS_WEBHOOK: CashfreePayment;
	PAYMENT_SUCCESS: CashfreePayment;
	PAYMENT_FAILED_WEBHOOK: CashfreePayment;
	PAYMENT_USER_DROPPED_WEBHOOK: CashfreePayment;
};

export type CashfreeEventKeys = keyof CashfreeEvents;
