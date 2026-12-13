"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "design/brand/ui/alert";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { resolveCountryCode } from "utils";
import { api } from "@/hooks/api";
import type { Check } from "./details-step";
import { idsParser } from "./query";

/** Step 4. Anything that stops the purchase: staff account, owned courses, payment errors. */
export function ErrorStep({
	check,
	message,
	onBack,
}: {
	check?: Check;
	message?: string;
	onBack: () => void;
}) {
	const [countryParam] = useQueryState(
		"country",
		parseAsString.withDefault(""),
	);
	const [ids] = useQueryState("ids", idsParser);
	const country = resolveCountryCode(countryParam);

	const { data: quote } = useQuery({
		...api.course.quote.queryOptions({
			input: { ids, country: country ?? "IN" },
		}),
		enabled: !!country,
	});

	if (!country) return null;

	const owned = (quote?.items ?? [])
		.filter((item) => check?.purchased.includes(item.courseId))
		.map((item) => item.name)
		.join(", ");

	return (
		<Card>
			<CardHeader>
				<CardTitle>We can't continue yet</CardTitle>
				<CardDescription>
					Fix this and try again. You were not charged.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{check?.staff && (
					<Alert variant="destructive">
						<AlertTitle>This is a staff account</AlertTitle>
						<AlertDescription>
							{check.staff === "both"
								? "This email and phone number belong to a staff account. Use different ones."
								: check.staff === "phone"
									? "This phone number belongs to a staff account. Use a different one."
									: "This email belongs to a staff account. Use a different one."}
						</AlertDescription>
					</Alert>
				)}
				{owned && (
					<Alert variant="destructive">
						<AlertTitle>You already own these courses</AlertTitle>
						<AlertDescription>
							{owned}. Go back and remove them, or log in to start learning.
						</AlertDescription>
					</Alert>
				)}
				{message && (
					<Alert variant="destructive">
						<AlertTitle>Payment could not start</AlertTitle>
						<AlertDescription>{message}</AlertDescription>
					</Alert>
				)}
			</CardContent>
			<CardFooter className="justify-between gap-3">
				<Button type="button" variant="outline" onClick={onBack}>
					Go back
				</Button>
				<Button render={<Link href="/login" />} nativeButton={false}>
					Log in
				</Button>
			</CardFooter>
		</Card>
	);
}
