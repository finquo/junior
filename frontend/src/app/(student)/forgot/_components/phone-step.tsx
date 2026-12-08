"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldDescription, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import { Spinner } from "design/ui/spinner";
import Link from "next/link";
import { authClient } from "@/lib/auth";

export function PhoneStep({
	phoneNumber,
	setPhoneNumber,
	onDone,
}: {
	phoneNumber: string;
	setPhoneNumber: (phoneNumber: string) => void;
	onDone: () => void;
}) {
	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.phoneNumber.requestPasswordReset({
				phoneNumber,
			});
			if (error) throw error;
		},
		onSuccess: onDone,
	});

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				mutate();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Forgot password</CardTitle>
					<CardDescription>We will send a code on WhatsApp</CardDescription>
				</CardHeader>
				<CardContent>
					<Field>
						<FieldLabel htmlFor="phone">Phone number</FieldLabel>
						<Input
							id="phone"
							type="tel"
							autoComplete="tel"
							placeholder="9876543210"
							value={phoneNumber}
							onChange={(e) => setPhoneNumber(e.target.value)}
						/>
						<FieldDescription>
							Outside India? Start with your country code.
						</FieldDescription>
					</Field>
				</CardContent>
				<CardFooter className="justify-between gap-2">
					<Button
						variant="neutral"
						render={<Link href="/login" />}
						nativeButton={false}
					>
						Back to login
					</Button>
					<Button type="submit" disabled={!phoneNumber.trim() || isPending}>
						{isPending && <Spinner />}
						Send code
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
