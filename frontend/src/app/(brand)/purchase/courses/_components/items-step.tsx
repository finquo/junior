"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DEFAULT_PURCHASE_EXPIRY_LABEL } from "backend/config";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "design/brand/ui/alert";
import { Badge } from "design/brand/ui/badge";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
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
import {
	AlertTriangleIcon,
	BookOpenTextIcon,
	GiftIcon,
	PlusIcon,
	XIcon,
} from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import {
	Countries,
	formatMoney,
	getLanguageName,
	resolveCountryCode,
} from "utils";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../_components/load-query";
import { idsParser, stepParser } from "./query";

type Quote = API_Returns["course"]["quote"];

function Cart({ quote }: { quote: Quote }) {
	const [ids, setIds] = useQueryState("ids", idsParser);
	const discountText = quote.discount
		? `-${formatMoney(quote.discount, quote.currency)}`
		: undefined;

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
			<ItemGroup>
				{paidItems.map((item) => {
					const children = complimentaryByParent.get(item.courseId) ?? [];

					return (
						<Item key={item.courseId} variant="surface">
							<ItemMedia className="size-9 rounded-brand-sm bg-brand-primary-soft text-brand-primary">
								<BookOpenTextIcon className="size-4" />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{item.name}</ItemTitle>
								{item.description && (
									<ItemDescription>{item.description}</ItemDescription>
								)}
								<ItemDescription>
									{langFlag(item.language)} {getLanguageName(item.language)}
								</ItemDescription>
								<ItemDescription>
									{formatMoney(item.price, quote.currency)}
									{item.anchorPrice && (
										<span className="ml-2 line-through opacity-70">
											{formatMoney(item.anchorPrice, quote.currency)}
										</span>
									)}
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								<Button
									type="button"
									variant="outline"
									size="icon-xs"
									aria-label={`Remove ${item.name}`}
									onClick={() =>
										void setIds(ids.filter((id) => id !== item.courseId))
									}
								>
									<XIcon />
								</Button>
							</ItemActions>
							{children.length > 0 && (
								<ItemGroup className="mt-2 basis-full">
									{children.map((child) => (
										<Item key={child.courseId} variant="default" size="sm">
											<ItemMedia className="size-8 rounded-brand-sm bg-brand-primary-soft text-brand-primary">
												<BookOpenTextIcon className="size-4" />
											</ItemMedia>
											<ItemContent>
												<ItemTitle>{child.name}</ItemTitle>
												{child.description && (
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
			</ItemGroup>
			<Card variant="primarySoft" size="sm">
				<CardContent className="space-y-3">
					<div className="flex items-center justify-between">
						<ItemContent>
							<ItemTitle>Subtotal</ItemTitle>
						</ItemContent>
						<ItemActions>
							{formatMoney(quote.subtotal, quote.currency)}
						</ItemActions>
					</div>

					{discountText && (
						<div className="flex justify-between">
							<ItemContent>
								<ItemTitle className="flex items-center gap-2">
									Offer Applied
									<Badge variant="amber">{quote.percentage}% off</Badge>
								</ItemTitle>
							</ItemContent>
							<ItemActions>{discountText}</ItemActions>
						</div>
					)}

					<div className="flex justify-between font-semibold">
						<ItemContent>
							<ItemTitle>Total</ItemTitle>
						</ItemContent>
						<ItemActions>
							{formatMoney(quote.amount, quote.currency)}
						</ItemActions>
					</div>

					<div className="flex justify-between text-brand-muted text-sm">
						<ItemContent>
							<ItemTitle>Course access</ItemTitle>
						</ItemContent>
						<ItemActions>{DEFAULT_PURCHASE_EXPIRY_LABEL}</ItemActions>
					</div>
				</CardContent>
			</Card>
		</>
	);
}

function MoreCourses() {
	const [countryParam] = useQueryState(
		"country",
		parseAsString.withDefault(""),
	);
	const [ids, setIds] = useQueryState("ids", idsParser);
	const country = resolveCountryCode(countryParam);
	const { data: quote } = useQuery({
		...api.course.quote.queryOptions({
			input: { ids, country: country ?? "IN" },
		}),
		enabled: !!country && ids.length > 0,
	});

	if (!country) return null;

	const quoteIds =
		ids.length > 0 ? (quote?.items.map((item) => item.courseId) ?? []) : [];
	const excludedIds = new Set([...ids, ...quoteIds]);

	return (
		<LoadQuery
			label="Courses"
			api={api.course.list.queryOptions({ input: { country } })}
			skeleton={{ className: "h-16 w-full", count: 2 }}
			empty={() => (
				<ItemDescription>No other courses available.</ItemDescription>
			)}
			wrapper={(c) => (
				<Card id="more-courses">
					<CardHeader>
						<CardTitle>Add more courses</CardTitle>
					</CardHeader>
					<CardContent>
						<ItemGroup>{c}</ItemGroup>
					</CardContent>
				</Card>
			)}
		>
			{(courses) => {
				const others = courses.filter((course) => !excludedIds.has(course.id));

				if (others.length === 0)
					return (
						<Item variant="surface">
							<ItemContent>
								<ItemTitle>You selected all</ItemTitle>
								<ItemDescription>No other courses available.</ItemDescription>
							</ItemContent>
						</Item>
					);

				return others.map((course) => (
					<Item key={course.id} variant="surface">
						<ItemContent>
							<ItemTitle>{course.name}</ItemTitle>
							{course.description && (
								<ItemDescription>{course.description}</ItemDescription>
							)}
							<ItemDescription>
								{langFlag(course.language)} {getLanguageName(course.language)}
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Button
								type="button"
								size="sm"
								onClick={() => void setIds([...ids, course.id])}
							>
								Add
								<PlusIcon />
							</Button>
						</ItemActions>
					</Item>
				));
			}}
		</LoadQuery>
	);
}

export function ItemsStep() {
	const [countryParam] = useQueryState(
		"country",
		parseAsString.withDefault(""),
	);
	const [ids] = useQueryState("ids", idsParser);
	const [, setStep] = useQueryState("step", stepParser);
	const country = resolveCountryCode(countryParam);

	if (!country) return null;

	const hasIds = ids.length > 0;
	const hasMultipleCurrencies = Object.keys(Countries).length > 1;

	return (
		<div className="space-y-4">
			{hasIds && (
				<LoadQuery
					label="Offers"
					api={{
						...api.course.quote.queryOptions({ input: { ids, country } }),
						placeholderData: keepPreviousData,
					}}
					pending={null}
					empty={() => null}
					error={() => null}
				>
					{(quote) => {
						const paidCount = quote.items.filter(
							(item) => !item.complimentary,
						).length;
						const nextOffer = quote.discounts.find(
							(rule) => rule.count > paidCount,
						);
						if (!nextOffer) return null;

						return (
							<Alert variant="primarySoft">
								<AlertTitle>Children in different grades?</AlertTitle>
								<AlertDescription>
									{`Get ${nextOffer.percentage}% off ${nextOffer.count} or more courses`}
								</AlertDescription>
								<AlertAction>
									<Button
										type="button"
										variant="outline"
										size="xs"
										onClick={() =>
											document
												.getElementById("more-courses")
												?.scrollIntoView({ behavior: "smooth" })
										}
									>
										<GiftIcon />
										Offer
									</Button>
								</AlertAction>
							</Alert>
						);
					}}
				</LoadQuery>
			)}

			<Card>
				<CardHeader>
					<CardTitle>Your courses</CardTitle>
					<CardDescription>
						Offer applies automatically after adding more courses.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{hasIds ? (
						<LoadQuery
							label="Cart"
							api={{
								...api.course.quote.queryOptions({ input: { ids, country } }),
								placeholderData: keepPreviousData,
							}}
							skeleton={{ className: "h-20 w-full", count: ids.length }}
						>
							{(quote) => <Cart quote={quote} />}
						</LoadQuery>
					) : (
						<ItemGroup>
							<Item variant="surface">
								<ItemContent>
									<ItemTitle>No courses selected</ItemTitle>
									<ItemDescription>
										Pick at least one course to continue.
									</ItemDescription>
								</ItemContent>
							</Item>
						</ItemGroup>
					)}
				</CardContent>
				<CardFooter
					className={
						hasMultipleCurrencies ? "justify-between gap-3" : "justify-end"
					}
				>
					{hasMultipleCurrencies && (
						<Button
							type="button"
							variant="outline"
							onClick={() => void setStep("currency")}
						>
							Back
						</Button>
					)}
					<Button
						type="button"
						onClick={() => void setStep("details")}
						disabled={!hasIds}
					>
						Continue
					</Button>
				</CardFooter>
			</Card>

			{hasIds && (
				<LoadQuery
					label="Complimentary notice"
					api={{
						...api.course.quote.queryOptions({ input: { ids, country } }),
						placeholderData: keepPreviousData,
					}}
					pending={null}
					empty={() => null}
					error={() => null}
				>
					{(quote) => {
						const redundant = quote.items.filter(
							(item) => item.complimentary && ids.includes(item.courseId),
						);
						if (redundant.length === 0) return null;

						const names = redundant.map((item) => item.name).join(", ");
						const verb = redundant.length === 1 ? "is" : "are";
						const message = `${names} ${verb} already included for free with your selected course, so you won't be charged for it.`;

						return (
							<Alert variant="warning">
								<AlertTriangleIcon />
								<AlertTitle>Complimentary course already selected</AlertTitle>
								<AlertDescription>{message}</AlertDescription>
							</Alert>
						);
					}}
				</LoadQuery>
			)}

			<MoreCourses />
		</div>
	);
}
