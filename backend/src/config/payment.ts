import type { CurrencyCode } from "utils";
import { z } from "zod";

export const AllowedCurrencies = [
	"INR",
] as const satisfies readonly CurrencyCode[];

export const AllowedCurrencyZod = z.enum(AllowedCurrencies);

export const PaymentMethodLabels = {
	cash: "Cash",
	bank_transfer: "Bank Transfer",
	upi: "UPI",
	card: "Card",
	cheque: "Cheque",
	cashfree: "Cashfree",
} as const;

export type PaymentMethod = keyof typeof PaymentMethodLabels;

export const PaymentMethods = Object.keys(PaymentMethodLabels) as [
	PaymentMethod,
	...PaymentMethod[],
];

export const PaymentMethodZod = z.enum(PaymentMethods);

export const OrderTypes = ["course", "custom"] as const;
export const OrderStatuses = ["pending", "paid", "failed", "expired"] as const;
export const OrderItemTypes = [
	"course",
	"program",
	"workshop",
	"custom",
] as const;

export type OrderType = (typeof OrderTypes)[number];
export type OrderStatus = (typeof OrderStatuses)[number];
