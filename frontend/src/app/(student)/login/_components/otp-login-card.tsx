"use client";

import { useMutation } from "@tanstack/react-query";
import { PhoneInput } from "design/reui/phone-input";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldLabel } from "design/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "design/ui/input-otp";
import { Spinner } from "design/ui/spinner";
import { toast } from "design/ui/toast";
import { useQueryState } from "nuqs";
import { useState } from "react";
import { authClient } from "@/lib/auth";

export function OtpLoginCard({ callbackURL }: { callbackURL: string }) {
	const [phoneNumber, setPhoneNumber] = useQueryState("phoneNumber", {
		defaultValue: "",
	});
	const [code, setCode] = useState("");
	const [otpSent, setOtpSent] = useState(false);

	const { mutate: sendOtp, isPending: isSending } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.phoneNumber.sendOtp({
				phoneNumber: phoneNumber.trim(),
			});
			if (error) throw error;
		},
		onSuccess: () => {
			setCode("");
			if (otpSent) {
				toast.add({ title: "Code sent again", type: "success" });
			} else {
				setOtpSent(true);
			}
		},
	});

	const { mutate: verifyOtp, isPending: isVerifying } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.phoneNumber.verify({
				phoneNumber: phoneNumber.trim(),
				code,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			window.location.assign(callbackURL);
		},
	});

	if (!otpSent) {
		return (
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					sendOtp();
				}}
			>
				<Card>
					<CardHeader>
						<CardTitle>Login with OTP</CardTitle>
						<CardDescription>
							We will send a 6-digit login code on WhatsApp
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Field>
							<FieldLabel htmlFor="otp-phone">Phone number</FieldLabel>
							<PhoneInput
								id="otp-phone"
								international
								defaultCountry="IN"
								autoComplete="tel"
								placeholder="Enter phone number"
								value={phoneNumber || undefined}
								onChange={(value) => setPhoneNumber(value ?? "")}
							/>
						</Field>
					</CardContent>
					<CardFooter className="justify-end">
						<Button type="submit" disabled={!phoneNumber.trim() || isSending}>
							{isSending && <Spinner />}
							Send OTP
						</Button>
					</CardFooter>
				</Card>
			</form>
		);
	}

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				if (code.length === 6) verifyOtp();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Enter code</CardTitle>
					<CardDescription>
						Enter the 6-digit code sent to {phoneNumber}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Field>
						<FieldLabel htmlFor="login-otp">6 digit code</FieldLabel>
						<InputOTP
							id="login-otp"
							maxLength={6}
							inputMode="numeric"
							autoComplete="one-time-code"
							value={code}
							onChange={setCode}
						>
							<InputOTPGroup>
								<InputOTPSlot index={0} />
								<InputOTPSlot index={1} />
								<InputOTPSlot index={2} />
								<InputOTPSlot index={3} />
								<InputOTPSlot index={4} />
								<InputOTPSlot index={5} />
							</InputOTPGroup>
						</InputOTP>
					</Field>
				</CardContent>
				<CardFooter className="justify-between gap-2">
					<Button
						type="button"
						variant="neutral"
						disabled={isVerifying}
						onClick={() => {
							setOtpSent(false);
							setCode("");
						}}
					>
						Change number
					</Button>
					<ButtonGroup>
						<Button
							type="button"
							variant="neutral"
							disabled={isSending || isVerifying}
							onClick={() => sendOtp()}
						>
							{isSending && <Spinner />}
							Resend
						</Button>
						<Button type="submit" disabled={code.length !== 6 || isVerifying}>
							{isVerifying && <Spinner />}
							Sign In
						</Button>
					</ButtonGroup>
				</CardFooter>
			</Card>
		</form>
	);
}
