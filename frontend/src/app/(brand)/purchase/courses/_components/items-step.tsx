"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
	AllowedCurrencies,
	DEFAULT_PURCHASE_EXPIRY_LABEL,
} from "backend/config";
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
import { Input } from "design/brand/ui/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/brand/ui/item";
import {
	AlertTriangleIcon,
	GiftIcon,
	PlusIcon,
	TicketPercentIcon,
} from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { formatLocaleLabel, formatMoney } from "utils";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { orpc } from "@/lib/api";
import { LoadQuery } from "../../../_components/load-query";
import { AppliedCoupon } from "./applied-coupon";
import { CartItems } from "./cart-items";
import { couponParser, idsParser, stepParser } from "./query";

type Quote = API_Returns["course"]["quote"];

function CouponBox({ quote }: { quote: Quote }) {
	const [ids] = useQueryState("ids", idsParser);
	const [coupon, setCoupon] = useQueryState("coupon", couponParser);
	const [code, setCode] = useState("");
	const [checking, setChecking] = useState(false);

	if (coupon && quote.coupon)
		return (
			<AppliedCoupon
				coupon={quote.coupon}
				onRemove={() => void setCoupon("")}
			/>
		);

	return (
		<div className="flex gap-2">
			<Input
				value={code}
				placeholder="Coupon code"
				disabled={checking}
				onChange={(event) => setCode(event.target.value.toUpperCase())}
			/>
			<Button
				type="button"
				variant="outline"
				disabled={checking || !code.trim()}
				onClick={async () => {
					const currency = AllowedCurrencies.find(
						(item) => item === quote.currency,
					);
					if (!currency) return;

					setChecking(true);
					try {
						const checked = await orpc.course.quote({
							ids,
							currency,
							coupon: code,
						});
						await setCoupon(checked.couponCode ?? "");
						setCode("");
					} catch (error) {
						toast.error({
							title:
								error instanceof Error ? error.message : "Invalid coupon code",
						});
					}
					setChecking(false);
				}}
			>
				Apply
			</Button>
		</div>
	);
}

function Cart({ quote }: { quote: Quote }) {
	const [ids, setIds] = useQueryState("ids", idsParser);

	return (
		<>
			<ItemGroup>
				<CartItems
					quote={quote}
					onRemove={(courseId) =>
						void setIds(ids.filter((id) => id !== courseId))
					}
				/>
			</ItemGroup>
			<CouponBox quote={quote} />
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

					{quote.couponPercentage > 0 && (
						<div className="flex justify-between">
							<ItemContent>
								<ItemTitle className="flex items-center gap-2">
									Coupon {quote.couponCode}
									<Badge variant="amber">{quote.couponPercentage}% off</Badge>
									{!quote.couponApplied && (
										<Tooltip>
											<TooltipTrigger asChild>
												<Badge variant="outline">Not applied</Badge>
											</TooltipTrigger>
											<TooltipContent>
												Only one offer applies at a time.
											</TooltipContent>
										</Tooltip>
									)}
								</ItemTitle>
							</ItemContent>
							<ItemActions
								className={
									quote.couponApplied
										? undefined
										: "text-muted-foreground line-through"
								}
							>
								-{formatMoney(quote.couponDiscount, quote.currency)}
							</ItemActions>
						</div>
					)}

					{quote.bundlePercentage > 0 && (
						<div className="flex justify-between">
							<ItemContent>
								<ItemTitle className="flex items-center gap-2">
									{quote.bundleCount} course offer
									<Badge variant="amber">{quote.bundlePercentage}% off</Badge>
									{!quote.bundleApplied && (
										<Tooltip>
											<TooltipTrigger asChild>
												<Badge variant="outline">Not applied</Badge>
											</TooltipTrigger>
											<TooltipContent>
												Only one offer applies at a time.
											</TooltipContent>
										</Tooltip>
									)}
								</ItemTitle>
							</ItemContent>
							<ItemActions
								className={
									quote.bundleApplied
										? undefined
										: "text-muted-foreground line-through"
								}
							>
								-{formatMoney(quote.bundleDiscount, quote.currency)}
							</ItemActions>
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
	const [currencyParam] = useQueryState(
		"currency",
		parseAsString.withDefault(""),
	);
	const [ids, setIds] = useQueryState("ids", idsParser);
	const [coupon] = useQueryState("coupon", couponParser);
	const currency = AllowedCurrencies.find(
		(code) => code === currencyParam.toUpperCase(),
	);
	const { data: quote } = useQuery({
		...api.course.quote.queryOptions({
			input: {
				ids,
				currency: currency ?? AllowedCurrencies[0],
				coupon: coupon || undefined,
			},
		}),
		enabled: !!currency && ids.length > 0,
	});

	if (!currency) return null;

	const quoteIds =
		ids.length > 0 ? (quote?.items.map((item) => item.courseId) ?? []) : [];
	const excludedIds = new Set([...ids, ...quoteIds]);

	return (
		<LoadQuery
			label="Courses"
			api={api.course.list.queryOptions({ input: { currency } })}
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
				const others = courses.filter(
					(course) => !course.hidden && !excludedIds.has(course.id),
				);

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
								{formatLocaleLabel(course.language)}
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
	const [currencyParam] = useQueryState(
		"currency",
		parseAsString.withDefault(""),
	);
	const [ids] = useQueryState("ids", idsParser);
	const [coupon] = useQueryState("coupon", couponParser);
	const [, setStep] = useQueryState("step", stepParser);
	const currency = AllowedCurrencies.find(
		(code) => code === currencyParam.toUpperCase(),
	);

	if (!currency) return null;

	const hasIds = ids.length > 0;
	const hasMultipleCurrencies = AllowedCurrencies.length > 1;

	return (
		<div className="space-y-4">
			{hasIds && (
				<LoadQuery
					label="Offers"
					api={{
						...api.course.quote.queryOptions({
							input: { ids, currency, coupon: coupon || undefined },
						}),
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
								...api.course.quote.queryOptions({
									input: { ids, currency, coupon: coupon || undefined },
								}),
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
						...api.course.quote.queryOptions({
							input: { ids, currency, coupon: coupon || undefined },
						}),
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
