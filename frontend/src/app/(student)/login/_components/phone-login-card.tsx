"use client";

import { PhoneInput } from "design/reui/phone-input";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import { Spinner } from "design/ui/spinner";
import Link from "next/link";
import { useQueryState } from "nuqs";
import { useState } from "react";
import { MutationButton } from "@/hooks/button";
import { authClient } from "@/lib/auth";
import { PasswordField } from "./password-field";

function PhoneFields({
	phoneNumber,
	setPhoneNumber,
	password,
	setPassword,
	defaultVisible,
}: {
	phoneNumber: string;
	setPhoneNumber: (phoneNumber: string) => void;
	password: string;
	setPassword: (password: string) => void;
	defaultVisible?: boolean;
}) {
	return (
		<CardContent>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="phone-login">Phone number</FieldLabel>
					<PhoneInput
						id="phone-login"
						international
						defaultCountry="IN"
						autoComplete="tel"
						placeholder="Enter phone number"
						value={phoneNumber || undefined}
						onChange={(value) => setPhoneNumber(value ?? "")}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="phone-password">Password</FieldLabel>
					<PasswordField
						id="phone-password"
						autoComplete="current-password"
						value={password}
						onChange={setPassword}
						defaultVisible={defaultVisible}
					/>
				</Field>
			</FieldGroup>
		</CardContent>
	);
}

export function PhoneLoginCard({ callbackURL }: { callbackURL: string }) {
	const [phoneNumber, setPhoneNumber] = useQueryState("phoneNumber", {
		defaultValue: "",
	});
	const [passwordParam] = useQueryState("password", { defaultValue: "" });
	const [password, setPassword] = useState(passwordParam);
	const canSubmit = Boolean(phoneNumber.trim() && password);
	const fields = { phoneNumber, setPhoneNumber, password, setPassword };

	return (
		<MutationButton
			api={{
				mutationKey: ["login-with-phone-password"],
				mutationFn: async () => {
					const { data, error } = await authClient.signIn.phoneNumber({
						phoneNumber: phoneNumber.trim(),
						password,
					});
					if (error) throw error;
					window.location.assign(callbackURL);
					return data;
				},
			}}
			wrapper={(children, mutate) => (
				<form
					noValidate
					onSubmit={(e) => {
						e.preventDefault();
						mutate();
					}}
				>
					<Card>
						<CardHeader>
							<CardTitle>Login with phone</CardTitle>
							<CardDescription>
								Sign in using your registered phone number and password
							</CardDescription>
						</CardHeader>
						{children}
					</Card>
				</form>
			)}
			children={
				<>
					<PhoneFields {...fields} />
					<CardFooter className="justify-between">
						<Button
							variant="neutral"
							render={<Link href="/forgot" />}
							nativeButton={false}
						>
							Forgot password
						</Button>
						<Button type="submit" disabled={!canSubmit}>
							Sign In
						</Button>
					</CardFooter>
				</>
			}
			isPending={
				<CardFooter className="justify-end">
					<Button disabled>
						<Spinner />
						Signing In...
					</Button>
				</CardFooter>
			}
			isSuccess={
				<CardFooter className="justify-end">
					<Button disabled>
						<Spinner />
						Redirecting...
					</Button>
				</CardFooter>
			}
			isError={
				<>
					<PhoneFields {...fields} defaultVisible />
					<CardFooter className="justify-between">
						<Button
							variant="neutral"
							render={<Link href="/forgot" />}
							nativeButton={false}
						>
							Forgot password
						</Button>
						<Button type="submit" variant="red" disabled={!canSubmit}>
							Error! Try Again
						</Button>
					</CardFooter>
				</>
			}
		/>
	);
}
