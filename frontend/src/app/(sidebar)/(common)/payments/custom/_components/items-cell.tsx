"use client";

import { useQuery } from "@tanstack/react-query";
import { ListIcon } from "lucide-react";
import { itemIcons } from "@/app/(brand)/payment/custom/[id]/_components/summary";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type PaymentRecord = API_Returns["core"]["purchaseOrder"]["list"][number];

const MAX_INLINE_ITEMS = 5;

function ItemCards({ items }: { items: PaymentRecord["items"] }) {
	const { data: courses = [] } = useQuery(api.core.course.list.queryOptions());
	const { data: programs = [] } = useQuery(
		api.core.program.list.queryOptions(),
	);
	const names = new Map(
		[...courses, ...programs].map((row) => [row.id, row.name]),
	);

	return (
		<ItemGroup>
			{items.map((item) => {
				const Icon = itemIcons[item.type];
				return (
					<Item key={`${item.type}:${item.id}`} variant="outline" size="sm">
						<ItemMedia variant="icon">
							<Icon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{names.get(item.id) ?? item.id}</ItemTitle>
							<ItemDescription>
								{item.type}
								{item.complimentary && " · free"}
							</ItemDescription>
						</ItemContent>
					</Item>
				);
			})}
		</ItemGroup>
	);
}

/** Up to five item cards inline; more open in a dialog. */
export function ItemsCell({ items }: { items: PaymentRecord["items"] }) {
	if (items.length <= MAX_INLINE_ITEMS) return <ItemCards items={items} />;

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button type="button" variant="outline" size="sm">
					<ListIcon />
					{items.length} items
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Items</DialogTitle>
					<DialogDescription>
						{items.length} items in this payment.
					</DialogDescription>
				</DialogHeader>
				<ItemCards items={items} />
				<DialogFooter>
					<DialogClose asChild>
						<Button type="button">Done</Button>
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
