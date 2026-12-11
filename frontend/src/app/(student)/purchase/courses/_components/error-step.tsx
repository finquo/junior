"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import Link from "next/link";
import type { CountryCodes } from "utils";
import { api } from "@/hooks/api";
import type { Check } from "./details-step";

/** Step 4. Anything that stops the purchase: staff account, owned courses, payment errors. */
export function ErrorStep({
	country,
	ids,
	check,
	message,
	onBack,
}: {
	country: CountryCodes;
	ids: string[];
	check?: Check;
	message?: string;
	onBack: () => void;
}) {
	const { data: quote } = useQuery(
		api.course.quote.queryOptions({ input: { ids, country } }),
	);

	const owned = (quote?.items ?? [])
		.filter((item) => check?.purchased.includes(item.courseId))
		.map((item) => item.name)
		.join(", ");

	return (
		<Card>
			<CardHeader>
				<CardTitle>We can't continue yet</CardTitle>
				<CardDescription>Fix this and try again. You were not charged.</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{check?.staff && (
					<Alert variant="destructive">
						<AlertTitle>This is a staff account</AlertTitle>
						<AlertDescription>
							This email or phone number belongs to a staff account. Use a
							different one.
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
				<Button type="button" variant="neutral" onClick={onBack}>
					Go back
				</Button>
				<Button variant="violet" render={<Link href="/login" />} nativeButton={false}>
					Log in
				</Button>
			</CardFooter>
		</Card>
	);
}
