"use client";

import { Badge } from "design/brand/ui/badge";
import { Button } from "design/brand/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/brand/ui/item";
import { langFlag } from "language-emoji";
import { BookOpenTextIcon, XIcon } from "lucide-react";
import { formatMoney, getLanguageName } from "utils";
import type { API_Returns } from "@/lib/api";

type Quote = API_Returns["course"]["quote"];

export function CartItems({
	quote,
	onRemove,
}: {
	quote: Quote;
	onRemove?: (courseId: string) => void;
}) {
	const paidItems = quote.items.filter((item) => !item.complimentary);
	const complimentaryByParent = new Map<string, Quote["items"]>();
	for (const item of quote.items) {
		if (!item.complimentary || !item.parentId) continue;
		const list = complimentaryByParent.get(item.parentId) ?? [];
		list.push(item);
		complimentaryByParent.set(item.parentId, list);
	}

	return (
		<>
			{paidItems.map((item) => {
				const children = complimentaryByParent.get(item.courseId) ?? [];
				const paidAction = onRemove ? (
					<Button
						type="button"
						variant="outline"
						size="icon-xs"
						aria-label={`Remove ${item.name}`}
						onClick={() => onRemove(item.courseId)}
					>
						<XIcon />
					</Button>
				) : (
					formatMoney(item.price, quote.currency)
				);

				return (
					<Item key={item.courseId} variant="surface">
						<ItemMedia className="size-9 rounded-brand-sm bg-brand-primary-soft text-brand-primary">
							<BookOpenTextIcon className="size-4" />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{item.name}</ItemTitle>
							{onRemove && item.description && (
								<ItemDescription>{item.description}</ItemDescription>
							)}
							<ItemDescription>
								{langFlag(item.language)} {getLanguageName(item.language)}
							</ItemDescription>
							{onRemove && (
								<ItemDescription>
									{formatMoney(item.price, quote.currency)}
									{item.anchorPrice && (
										<span className="ml-2 line-through opacity-70">
											{formatMoney(item.anchorPrice, quote.currency)}
										</span>
									)}
								</ItemDescription>
							)}
						</ItemContent>
						<ItemActions>{paidAction}</ItemActions>
						{children.length > 0 && (
							<ItemGroup className="mt-2 basis-full">
								{children.map((child) => (
									<Item key={child.courseId} variant="default" size="sm">
										<ItemMedia className="size-8 rounded-brand-sm bg-brand-primary-soft text-brand-primary">
											<BookOpenTextIcon className="size-4" />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{child.name}</ItemTitle>
											{onRemove && child.description && (
												<ItemDescription>{child.description}</ItemDescription>
											)}
											<ItemDescription>
												{langFlag(child.language)}{" "}
												{getLanguageName(child.language)}
											</ItemDescription>
										</ItemContent>
										<ItemActions>
											<Badge variant="amber">Free</Badge>
										</ItemActions>
									</Item>
								))}
							</ItemGroup>
						)}
					</Item>
				);
			})}
		</>
	);
}
