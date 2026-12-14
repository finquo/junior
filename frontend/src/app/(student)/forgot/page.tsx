"use client";

import { Tabs, TabsContent } from "design/ui/tabs";
import { useQueryState } from "nuqs";
import { useState } from "react";
import { Container } from "../_components/container";
import { OtpStep } from "./_components/otp-step";
import { PasswordStep } from "./_components/password-step";
import { PhoneStep } from "./_components/phone-step";

export default function Page() {
	const [step, setStep] = useState<"phone" | "otp" | "password">("phone");
	const [phoneNumber, setPhoneNumber] = useQueryState("phoneNumber", {
		defaultValue: "",
	});
	const [otp, setOtp] = useState("");

	return (
		<Container center>
			<Tabs value={step} className="w-full max-w-md">
				<TabsContent value="phone">
					<PhoneStep
						phoneNumber={phoneNumber}
						setPhoneNumber={setPhoneNumber}
						onDone={() => {
							setOtp("");
							setStep("otp");
						}}
					/>
				</TabsContent>
				<TabsContent value="otp">
					<OtpStep
						phoneNumber={phoneNumber}
						otp={otp}
						setOtp={setOtp}
						onBack={() => setStep("phone")}
						onDone={() => setStep("password")}
					/>
				</TabsContent>
				<TabsContent value="password">
					<PasswordStep
						phoneNumber={phoneNumber}
						otp={otp}
						onInvalidOtp={() => {
							setOtp("");
							setStep("otp");
						}}
					/>
				</TabsContent>
			</Tabs>
		</Container>
	);
}
