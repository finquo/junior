"use client";

import type { OrderItemTypes } from "backend/config";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/brand/ui/item";
import {
	BookOpenIcon,
	ComponentIcon,
	type LucideIcon,
	PresentationIcon,
	ReceiptIcon,
	UserIcon,
} from "lucide-react";
import { formatMoney } from "utils";
import type { API_Returns } from "@/lib/api";

export const itemIcons: Record<(typeof OrderItemTypes)[number], LucideIcon> = {
	course: BookOpenIcon,
	program: ComponentIcon,
	workshop: PresentationIcon,
	custom: ReceiptIcon,
};

type Payment = API_Returns["customPayment"]["get"];

export function Items({ payment }: { payment: Payment }) {
	return (
		<ItemGroup>
			{payment.items.map((item) => {
				const Icon = itemIcons[item.type];
				return (
					<Item key={`${item.type}:${item.id}`} variant="surface">
						<ItemMedia>
							<Icon className="size-5" />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{item.name}</ItemTitle>
							<ItemDescription>{item.type}</ItemDescription>
						</ItemContent>
					</Item>
				);
			})}
			<Item variant="primarySoft">
				<ItemContent>
					<ItemTitle>Total</ItemTitle>
				</ItemContent>
				<ItemActions className="font-semibold">
					{formatMoney(payment.amount, payment.currency)}
				</ItemActions>
			</Item>
		</ItemGroup>
	);
}

export function Summary({
	payment,
	buyer,
}: {
	payment: Payment;
	buyer: { name?: string; email?: string; phoneNumber?: string };
}) {
	return (
		<ItemGroup>
			<Item variant="surface">
				<ItemMedia>
					<UserIcon className="size-5" />
				</ItemMedia>
				<ItemContent>
					<ItemTitle>{buyer.name}</ItemTitle>
					<ItemDescription>
						{buyer.email} · {buyer.phoneNumber}
					</ItemDescription>
				</ItemContent>
			</Item>
			<Items payment={payment} />
		</ItemGroup>
	);
}
