"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/ui/item";
import { MinusIcon, PlusIcon } from "lucide-react";
import { type CountryCodes, formatMoney } from "utils";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../_components/load-query";

type Quote = API_Returns["course"]["quote"];

function Cart({
	quote,
	ids,
	setIds,
}: {
	quote: Quote;
	ids: string[];
	setIds: (ids: string[]) => void;
}) {
	const nextOffer = quote.discounts.find((rule) => rule.count > ids.length);
	const offerText = nextOffer
		? `Add ${nextOffer.count - ids.length} more to save ${nextOffer.percentage}%`
		: undefined;
	const discountText = quote.discount
		? `-${formatMoney(quote.discount, quote.currency)}`
		: undefined;

	return (
		<ItemGroup>
			{quote.items.map((item) => {
				const original = item.anchorPrice
					? ` (was ${formatMoney(item.anchorPrice, quote.currency)})`
					: "";

				return (
					<Item key={item.courseId} variant="neutral">
						<ItemContent>
							<ItemTitle>{item.name}</ItemTitle>
							<ItemDescription>
								{formatMoney(item.price, quote.currency)}
								{original}
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Button
								type="button"
								size="icon-sm"
								variant="orange"
								aria-label={`Remove ${item.name}`}
								disabled={ids.length === 1}
								onClick={() => setIds(ids.filter((id) => id !== item.courseId))}
							>
								<MinusIcon />
							</Button>
						</ItemActions>
					</Item>
				);
			})}

			{offerText && (
				<Item variant="amber">
					<ItemContent>
						<ItemTitle>{offerText}</ItemTitle>
					</ItemContent>
				</Item>
			)}

			<Item variant="neutral">
				<ItemContent>
					<ItemTitle>Subtotal</ItemTitle>
				</ItemContent>
				<ItemActions>{formatMoney(quote.subtotal, quote.currency)}</ItemActions>
			</Item>

			{discountText && (
				<Item variant="neutral">
					<ItemContent>
						<ItemTitle>
							Offer <Badge variant="teal">{quote.percentage}% off</Badge>
						</ItemTitle>
					</ItemContent>
					<ItemActions>{discountText}</ItemActions>
				</Item>
			)}

			<Item variant="teal">
				<ItemContent>
					<ItemTitle>Total</ItemTitle>
				</ItemContent>
				<ItemActions>{formatMoney(quote.amount, quote.currency)}</ItemActions>
			</Item>
		</ItemGroup>
	);
}

function MoreCourses({
	country,
	ids,
	setIds,
}: {
	country: CountryCodes;
	ids: string[];
	setIds: (ids: string[]) => void;
}) {
	return (
		<LoadQuery
			label="Courses"
			api={api.course.list.queryOptions({ input: { country } })}
			skeleton={{ className: "h-16 w-full", count: 2 }}
			empty={() => <ItemDescription>No other courses available.</ItemDescription>}
		>
			{(courses) => {
				const others = courses.filter((course) => !ids.includes(course.id));

				return (
					<ItemGroup>
						{others.map((course) => (
							<Item key={course.id} variant="neutral">
								<ItemContent>
									<ItemTitle>{course.name}</ItemTitle>
									<ItemDescription>{course.description}</ItemDescription>
								</ItemContent>
								<ItemActions>
									<Button
										type="button"
										size="sm"
										variant="teal"
										onClick={() => setIds([...ids, course.id])}
									>
										<PlusIcon />
										Add
									</Button>
								</ItemActions>
							</Item>
						))}
					</ItemGroup>
				);
			}}
		</LoadQuery>
	);
}

/** Step 1. The cart, priced by the server on every change. */
export function ItemsStep({
	country,
	ids,
	setIds,
	onNext,
}: {
	country: CountryCodes;
	ids: string[];
	setIds: (ids: string[]) => void;
	onNext: () => void;
}) {
	return (
		<div className="flex flex-col gap-4">
			<Card>
				<CardHeader>
					<CardTitle>Your courses</CardTitle>
					<CardDescription>
						Remove a course or add more. Offers apply automatically.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<LoadQuery
						label="Cart"
						api={api.course.quote.queryOptions({ input: { ids, country } })}
						skeleton={{ className: "h-20 w-full", count: ids.length }}
					>
						{(quote) => <Cart quote={quote} ids={ids} setIds={setIds} />}
					</LoadQuery>
				</CardContent>
				<CardFooter className="justify-end gap-3">
					<Button type="button" onClick={onNext}>
						Continue
					</Button>
				</CardFooter>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Add more courses</CardTitle>
				</CardHeader>
				<CardContent>
					<MoreCourses country={country} ids={ids} setIds={setIds} />
				</CardContent>
			</Card>
		</div>
	);
}
