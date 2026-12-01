"use client";

import {
	LogOutIcon,
	MessageSquarePlusIcon,
	MoonIcon,
	SunIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { sileo as toast } from "sileo";
import { FeedbackDialog } from "@/components/custom/feedback-dialog";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { authClient, useAuth } from "@/hooks/auth";

async function stopImpersonating() {
	await authClient.admin.stopImpersonating(
		{},
		{
			throw: true,
			onSuccess: () => {
				toast.success({ title: "You’re back to your role" });
			},
		},
	);
}

async function signOut() {
	await authClient.signOut(
		{},
		{
			throw: true,
			onSuccess: () => {
				toast.success({ title: "You’re signed out" });
			},
		},
	);
}

export function SettingsCard() {
	const { impersonation } = useAuth();
	const { resolvedTheme, setTheme } = useTheme();

	const isDark = resolvedTheme === "dark";
	const ThemeIcon = isDark ? MoonIcon : SunIcon;
	const sessionLabel = impersonation ? "Stop Impersonating" : "Log Out";
	const sessionDescription = impersonation
		? "Go back to your own account."
		: "Sign out of Finquo on this device.";
	const sessionAction = impersonation ? stopImpersonating : signOut;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Settings</CardTitle>
				<CardDescription>Make Finquo just the way you like it</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item variant="outline">
						<ItemMedia variant="icon">
							<ThemeIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Dark Theme</ItemTitle>
							<ItemDescription>Easier on your eyes at night.</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Switch
								checked={isDark}
								onCheckedChange={(checked) =>
									setTheme(checked ? "dark" : "light")
								}
								aria-label="Dark theme"
							/>
						</ItemActions>
					</Item>
					<Item variant="outline">
						<ItemMedia variant="icon">
							<MessageSquarePlusIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Send Feedback</ItemTitle>
							<ItemDescription>
								Tell us what you like or what we can make better.
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<FeedbackDialog type="dashboard">
								<Button size="sm" variant="outline">
									Send
								</Button>
							</FeedbackDialog>
						</ItemActions>
					</Item>
					<Item variant="outline">
						<ItemMedia variant="icon">
							<LogOutIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{sessionLabel}</ItemTitle>
							<ItemDescription>{sessionDescription}</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Button
								size="sm"
								variant="destructive"
								onClick={() => void sessionAction()}
							>
								<LogOutIcon />
								{sessionLabel}
							</Button>
						</ItemActions>
					</Item>
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
