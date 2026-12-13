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
		payment_message?: string;
	};
	customer_details: {
		customer_name?: string;
		customer_email?: string;
		customer_phone?: string;
	};
	error_details?: {
		error_code?: string;
		error_description?: string;
		error_reason?: string;
		error_source?: string;
	};
};

// The docs name payment events both with and without the _WEBHOOK suffix.
export type CashfreeEvents = {
	PAYMENT_SUCCESS_WEBHOOK: CashfreePayment;
	PAYMENT_SUCCESS: CashfreePayment;
	PAYMENT_FAILED_WEBHOOK: CashfreePayment;
	PAYMENT_FAILED: CashfreePayment;
	PAYMENT_USER_DROPPED_WEBHOOK: CashfreePayment;
	PAYMENT_USER_DROPPED: CashfreePayment;
	PAYMENT_CHARGES_WEBHOOK: CashfreePayment;
	PAYMENT_CHARGES: CashfreePayment;
	PAYMENT_PENDING_WEBHOOK: CashfreePayment;
	REFUND_STATUS_WEBHOOK: Record<string, unknown>;
	SETTLEMENT_STATUS_WEBHOOK: Record<string, unknown>;
};

export type CashfreeEventKeys = keyof CashfreeEvents;
