"use client";

import { useQuery } from "@tanstack/react-query";
import { OrderItemTypes, type orderItemZod } from "backend/config";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { type CurrencyCode, formatMoney } from "utils";
import type { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemFooter,
	ItemGroup,
	ItemTitle,
} from "@/components/ui/item";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { api } from "@/hooks/api";

type OrderItem = z.infer<typeof orderItemZod>;

export function PaymentItems({
	value,
	onChange,
	currency,
	disabled,
}: {
	currency: CurrencyCode;
	value: OrderItem[];
	onChange: (next: OrderItem[]) => void;
	disabled?: boolean;
}) {
	const [type, setType] = useState<OrderItem["type"]>("course");
	const [id, setId] = useState<string>();

	const { data: courses = [] } = useQuery(api.core.course.list.queryOptions());
	const { data: programs = [] } = useQuery(
		api.core.program.list.queryOptions(),
	);

	const hasTable = type === "course" || type === "program";
	const options = type === "course" ? courses : programs;
	const names = new Map(
		[...courses, ...programs].map((row) => [row.id, row.name]),
	);

	const prices = new Map(
		[...courses, ...programs].map((row) => [row.id, row.price[currency]]),
	);
	const itemValue = (item: OrderItem) =>
		item.type === "course" || item.type === "program"
			? prices.get(item.id)
			: undefined;

	const key = (item: OrderItem) => `${item.type}:${item.id}`;
	const freeIdsOf = (item: OrderItem) =>
		item.type === "course" && !item.complimentary
			? Object.values(
					courses.find((row) => row.id === item.id)?.complimentary ?? {},
				)
			: [];
	const childrenOf = (parent: OrderItem) =>
		value.filter(
			(item) =>
				item.complimentary &&
				item.type === "course" &&
				freeIdsOf(parent).includes(item.id),
		);
	const nested = new Set(
		value.flatMap((parent) => childrenOf(parent).map(key)),
	);
	const topLevel = value.filter((item) => !nested.has(key(item)));

	const remove = (target: OrderItem) => {
		const rest = value.filter((item) => key(item) !== key(target));
		// Free extras stay only while a remaining item still offers them.
		onChange(
			rest.filter(
				(item) =>
					!item.complimentary ||
					rest.some((parent) => freeIdsOf(parent).includes(item.id)),
			),
		);
	};

	const row = (item: OrderItem) => (
		<>
			<ItemContent>
				<ItemTitle>{names.get(item.id) ?? item.id}</ItemTitle>
				<ItemDescription>
					{item.type}
					{itemValue(item) !== undefined &&
						` · ${formatMoney(itemValue(item) ?? 0, currency)}`}
				</ItemDescription>
			</ItemContent>
			<ItemActions>
				{item.complimentary && <Badge variant="success">Free</Badge>}
				<Button
					type="button"
					variant="destructive"
					size="icon-sm"
					disabled={disabled}
					onClick={() => remove(item)}
				>
					<Trash2Icon />
				</Button>
			</ItemActions>
		</>
	);

	const add = () => {
		const itemId = id?.trim();
		if (!itemId) return;

		// Adding a course that is already there as a free extra makes it a normal item.
		const next: OrderItem[] = value.map((item) =>
			item.id === itemId && item.type === type && item.complimentary
				? { id: item.id, type: item.type }
				: item,
		);
		const has = (checkId: string, checkType: OrderItem["type"]) =>
			next.some((item) => item.id === checkId && item.type === checkType);

		if (!has(itemId, type)) next.push({ id: itemId, type });

		// A course brings its complimentary courses; the financier can remove them below.
		const course =
			type === "course" ? courses.find((row) => row.id === itemId) : undefined;
		for (const freeId of Object.values(course?.complimentary ?? {})) {
			if (freeId && freeId !== itemId && !has(freeId, "course"))
				next.push({ id: freeId, type: "course", complimentary: true });
		}

		onChange(next);
		setId(undefined);
	};

	return (
		<>
			<Field>
				<FieldLabel htmlFor="item-type">Items</FieldLabel>
				<Select
					value={type}
					onValueChange={(next) => {
						if (!next) return;
						setType(next as OrderItem["type"]);
						setId(undefined);
					}}
					disabled={disabled}
				>
					<SelectTrigger id="item-type" className="w-full min-w-[200px]">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectGroup>
							{OrderItemTypes.map((itemType) => (
								<SelectItem key={itemType} value={itemType}>
									{itemType.charAt(0).toUpperCase() + itemType.slice(1)}
								</SelectItem>
							))}
						</SelectGroup>
					</SelectContent>
				</Select>
				{hasTable && (
					<Select
						value={id ?? ""}
						onValueChange={(next) => next && setId(next)}
						disabled={disabled}
					>
						<SelectTrigger className="w-full min-w-[200px]">
							<SelectValue placeholder={`Select a ${type}`}>
								{(itemId: string) => names.get(itemId) ?? itemId}
							</SelectValue>
						</SelectTrigger>
						<SelectContent>
							<SelectGroup>
								{options.map((row) => (
									<SelectItem key={row.id} value={row.id}>
										{row.name}
									</SelectItem>
								))}
							</SelectGroup>
						</SelectContent>
					</Select>
				)}
				{!hasTable && (
					<Input
						placeholder={`${type.toUpperCase()}-KOCHI`}
						value={id ?? ""}
						onChange={(event) => setId(event.target.value || undefined)}
						disabled={disabled}
					/>
				)}
				<Button
					type="button"
					variant="outline"
					onClick={add}
					disabled={disabled || !id}
				>
					<PlusIcon />
					Add item
				</Button>
			</Field>

			{topLevel.map((item) => (
				<Item key={key(item)} variant="outline">
					{row(item)}
					{childrenOf(item).length > 0 && (
						<ItemFooter>
							<ItemGroup>
								{childrenOf(item).map((child) => (
									<Item key={key(child)} variant="muted" size="sm">
										{row(child)}
									</Item>
								))}
							</ItemGroup>
						</ItemFooter>
					)}
				</Item>
			))}
		</>
	);
}

export function CartValue({
	items,
	currency,
	amount,
}: {
	items: OrderItem[];
	currency: CurrencyCode;
	amount?: number;
}) {
	const { data: courses = [] } = useQuery(api.core.course.list.queryOptions());
	const { data: programs = [] } = useQuery(
		api.core.program.list.queryOptions(),
	);

	const prices = new Map(
		[...courses, ...programs].map((row) => [row.id, row.price[currency]]),
	);
	const total = items.reduce((sum, item) => {
		if (item.complimentary) return sum;
		if (item.type !== "course" && item.type !== "program") return sum;
		return sum + (prices.get(item.id) ?? 0);
	}, 0);

	const hasAmount = amount !== undefined && amount > 0 && total > 0;
	const difference = total - (amount ?? 0);
	const percentage = Math.round((Math.abs(difference) / total) * 1000) / 10;
	const differenceLabel = difference < 0 ? "Above cart value" : "Discount";

	return (
		<ItemGroup>
			<Item variant="muted">
				<ItemContent>
					<ItemTitle>Cart value</ItemTitle>
					<ItemDescription>
						List price of the paid items. Workshop and custom items have no
						value.
					</ItemDescription>
				</ItemContent>
				<ItemActions>{formatMoney(total, currency)}</ItemActions>
			</Item>
			{hasAmount && (
				<>
					<Item variant="muted">
						<ItemContent>
							<ItemTitle>{differenceLabel}</ItemTitle>
							<ItemDescription>
								{formatMoney(total, currency)} − {formatMoney(amount, currency)}
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							{formatMoney(Math.abs(difference), currency)} ({percentage}%)
						</ItemActions>
					</Item>
					<Item variant="muted">
						<ItemContent>
							<ItemTitle>Amount</ItemTitle>
						</ItemContent>
						<ItemActions>{formatMoney(amount, currency)}</ItemActions>
					</Item>
				</>
			)}
		</ItemGroup>
	);
}
