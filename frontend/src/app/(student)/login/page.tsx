"use client";

import { Card } from "design/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "design/ui/tabs";
import { useQueryState } from "nuqs";
import { getClientBaseUrl } from "@/hooks/url";
import { Container } from "../_components/container";
import { EmailLoginCard } from "./_components/email-login-card";
import { OtpLoginCard } from "./_components/otp-login-card";
import { PhoneLoginCard } from "./_components/phone-login-card";

export default function Page() {
	const [tab, setTab] = useQueryState("tab", { defaultValue: "email" });
	const [redirect_to] = useQueryState("redirect_to", { defaultValue: "/me" });
	const callbackURL = getClientBaseUrl(redirect_to);

	return (
		<Container center>
			<Tabs
				value={tab}
				onValueChange={(value) => setTab(value)}
				className="w-full max-w-md space-y-4"
			>
				<TabsList className="grid w-full grid-cols-3 bg-card" render={<Card />}>
					<TabsTrigger value="email">Email</TabsTrigger>
					<TabsTrigger value="phone">Phone</TabsTrigger>
					<TabsTrigger value="otp">OTP</TabsTrigger>
				</TabsList>
				<TabsContent value="email">
					<EmailLoginCard callbackURL={callbackURL} />
				</TabsContent>
				<TabsContent value="phone">
					<PhoneLoginCard callbackURL={callbackURL} />
				</TabsContent>
				<TabsContent value="otp">
					<OtpLoginCard callbackURL={callbackURL} />
				</TabsContent>
			</Tabs>
		</Container>
	);
}
