"use client";

import { useMutation } from "@tanstack/react-query";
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
import { authClient } from "@/lib/auth";

export function OtpStep({
	phoneNumber,
	otp,
	setOtp,
	onBack,
	onDone,
}: {
	phoneNumber: string;
	otp: string;
	setOtp: (otp: string) => void;
	onBack: () => void;
	onDone: () => void;
}) {
	const { mutate: resend, isPending } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.phoneNumber.requestPasswordReset({
				phoneNumber,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			setOtp("");
			toast.add({ title: "Code sent again", type: "success" });
		},
	});

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				if (otp.length === 6) onDone();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Enter code</CardTitle>
					<CardDescription>
						If {phoneNumber} is registered, a code is on its way on WhatsApp
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Field>
						<FieldLabel htmlFor="otp">6 digit code</FieldLabel>
						<InputOTP
							id="otp"
							maxLength={6}
							inputMode="numeric"
							autoComplete="one-time-code"
							value={otp}
							onChange={setOtp}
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
				<CardFooter className="flex-wrap justify-between gap-2">
					<ButtonGroup>
						<Button variant="neutral" onClick={onBack}>
							Change number
						</Button>
						<Button
							variant="neutral"
							disabled={isPending}
							onClick={() => resend()}
						>
							{isPending && <Spinner />}
							Resend
						</Button>
					</ButtonGroup>
					<Button type="submit" disabled={otp.length !== 6}>
						Continue
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
