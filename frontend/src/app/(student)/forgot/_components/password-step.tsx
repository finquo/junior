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
import { Spinner } from "design/ui/spinner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth";
import { PasswordField } from "../../login/_components/password-field";

export function PasswordStep({
	phoneNumber,
	otp,
	onInvalidOtp,
}: {
	phoneNumber: string;
	otp: string;
	onInvalidOtp: () => void;
}) {
	const router = useRouter();
	const [password, setPassword] = useState("");

	const { mutate, isPending, isSuccess } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.phoneNumber.resetPassword({
				phoneNumber,
				otp,
				newPassword: password,
			});
			if (error) {
				// the code is only checked here, together with the new password
				if (error.code?.includes("OTP") || error.code === "TOO_MANY_ATTEMPTS")
					onInvalidOtp();
				throw error;
			}

			// if this fails, /me sends the user to /login
			await authClient.signIn.phoneNumber({ phoneNumber, password });
		},
		onSuccess: () => router.replace("/me"),
	});

	const isBusy = isPending || isSuccess;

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
					<CardTitle>New password</CardTitle>
					<CardDescription>Pick one you will remember</CardDescription>
				</CardHeader>
				<CardContent>
					<Field>
						<FieldLabel htmlFor="new-password">New password</FieldLabel>
						<PasswordField
							id="new-password"
							autoComplete="new-password"
							value={password}
							onChange={setPassword}
						/>
						<FieldDescription>At least 8 characters.</FieldDescription>
					</Field>
				</CardContent>
				<CardFooter className="justify-end">
					<Button type="submit" disabled={password.length < 8 || isBusy}>
						{isBusy && <Spinner />}
						Reset password
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
