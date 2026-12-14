"use client";

import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import { Spinner } from "design/ui/spinner";
import Link from "next/link";
import { useQueryState } from "nuqs";
import { MutationButton } from "@/hooks/button";
import { getClientBaseUrl } from "@/hooks/url";
import { authClient } from "@/lib/auth";
import { Container } from "../_components/container";
import { PasswordField } from "./_components/password-field";

function LoginFields({
	email,
	setEmail,
	password,
	setPassword,
	defaultVisible = false,
}: {
	email: string;
	setEmail: (email: string) => void;
	password: string;
	setPassword: (password: string) => void;
	defaultVisible?: boolean;
}) {
	return (
		<CardContent>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="email">Email</FieldLabel>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						placeholder="name@example.com"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="password">Password</FieldLabel>
					<PasswordField
						id="password"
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

export default function Page() {
	const [email, setEmail] = useQueryState("email", { defaultValue: "" });
	const [password, setPassword] = useQueryState("password", {
		defaultValue: "",
	});
	const [redirect_to] = useQueryState("redirect_to", { defaultValue: "/me" });
	const callbackURL = getClientBaseUrl(redirect_to);
	const fields = { email, setEmail, password, setPassword };
	const canSubmit = Boolean(email && password);

	return (
		<Container center>
			<MutationButton
				api={{
					mutationKey: ["login-with-password"],
					mutationFn: async () => {
						// Accept a bare username by appending the internal domain.
						const input = email.trim();
						const signInEmail = input.includes("@")
							? input
							: `${input.toLowerCase()}@finquo.ai`;

						const { data, error } = await authClient.signIn.email({
							email: signInEmail,
							password,
							callbackURL,
						});

						if (error) throw error;
						return data;
					},
				}}
				wrapper={(children, mutate) => (
					<form
						className="w-full max-w-md"
						noValidate
						onSubmit={(e) => {
							e.preventDefault();
							mutate();
						}}
					>
						<Card>
							<CardHeader>
								<CardTitle>Login</CardTitle>
								<CardDescription>
									Login with credentials you got from us
								</CardDescription>
							</CardHeader>
							{children}
						</Card>
					</form>
				)}
				children={
					<>
						<LoginFields {...fields} />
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
						<LoginFields {...fields} defaultVisible />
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
		</Container>
	);
}
