"use client";

import { getRelateTime } from "utils";
import { CopyButton } from "@/components/copy";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { formatDate, snakeToTitleCase } from "@/lib/utils";

type ProfileTableOverride<T extends object> = {
	[K in keyof T & string]?: (value: T[K], data: T) => React.ReactNode;
};

function formatLabel(key: string) {
	const label = snakeToTitleCase(key.replace(/([a-z0-9])([A-Z])/g, "$1_$2"));
	return (label ?? key).replace(/\bId\b/g, "ID");
}

function isIdKey(key: string) {
	return key.includes("_id") || key.includes("Id");
}

function isTimeKey(key: string) {
	return (
		/(?:^|_)(?:created|updated|last_updated)(?:_at)?$/i.test(key) ||
		/At$/.test(key)
	);
}

function toDate(value: unknown) {
	if (value instanceof Date) return value;
	if (typeof value !== "string" && typeof value !== "number") return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

function defaultRender(value: unknown): React.ReactNode {
	if (value === null || value === undefined || value === "") return null;
	if (value instanceof Date) return formatDate(value);
	if (typeof value === "boolean") return value ? "Yes" : "No";
	if (typeof value === "string" || typeof value === "number") return value;
	if (Array.isArray(value)) {
		return value.length === 0 ||
			value.some((item) => typeof item === "object" && item !== null)
			? null
			: value.join(", ");
	}
	return null;
}

function renderAction(
	key: string,
	value: unknown,
	hasOverride: boolean,
): React.ReactNode {
	if (hasOverride || value === null || value === undefined || value === "") {
		return null;
	}

	if (isIdKey(key)) {
		const text = String(value ?? "");
		return (
			<CopyButton
				text={() => text}
				label={formatLabel(key)}
				variant="outline"
				size="icon-xs"
			/>
		);
	}

	if (isTimeKey(key)) {
		const date = toDate(value);
		if (date) return `${getRelateTime(date)} ago`;
	}

	return null;
}

export function ProfileTable<T extends object>({
	data,
	override,
}: {
	data: T;
	override?: ProfileTableOverride<T>;
}) {
	const keys = Object.keys(data) as (keyof T & string)[];

	return (
		<Table>
			<TableBody>
				{keys.map((key) => {
					const render = override?.[key];
					const content = render
						? render(data[key], data)
						: defaultRender(data[key]);

					const isEmpty =
						content === null ||
						content === undefined ||
						content === false ||
						content === "";

					return (
						<TableRow key={key}>
							<TableCell className="font-medium">{formatLabel(key)}</TableCell>
							<TableCell>
								{isEmpty ? <Badge variant="muted">NULL</Badge> : content}
							</TableCell>
							<TableCell>
								{renderAction(key, data[key], Boolean(render))}
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}
