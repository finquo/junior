"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Spinner } from "design/ui/spinner";
import { Switch } from "design/ui/switch";
import { toast } from "design/ui/toast";
import {
	KeyRoundIcon,
	LogOutIcon,
	MessageSquarePlusIcon,
	MoonIcon,
	RotateCcwIcon,
	SunIcon,
	WifiOffIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { api, refetchAPIs } from "@/hooks/api";
import { authClient, useAuth } from "@/hooks/auth";
import { FeedbackDialog } from "../../../_components/feedback-dialog";
import { useLowData } from "../../../_components/low-data";
import { ChangePasswordDialog } from "./change-password";

async function stopImpersonating() {
	await authClient.admin.stopImpersonating(
		{},
		{
			throw: true,
			onSuccess: () => {
				toast.add({ title: "You’re back to your role", type: "success" });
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
				toast.add({ title: "You’re signed out", type: "success" });
			},
		},
	);
}

/** Dev only: turns onboarding back off; `OnboardingGate` then redirects to it. */
function ResetOnboardingItem() {
	const { mutate, isPending } = useMutation(
		api.student.resetOnboarding.mutationOptions({
			onSuccess: () => refetchAPIs([api.student.get.queryKey()]),
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't reset onboarding",
					type: "error",
				});
			},
		}),
	);

	if (process.env.NODE_ENV !== "development") return null;

	return (
		<Item>
			<ItemMedia variant="icon">
				<RotateCcwIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>Reset Onboarding</ItemTitle>
				<ItemDescription>Dev only. Show the onboarding again.</ItemDescription>
			</ItemContent>
			<ItemActions>
				<Button
					size="sm"
					variant="amber"
					disabled={isPending}
					onClick={() => mutate()}
				>
					{isPending && <Spinner />}
					Reset
				</Button>
			</ItemActions>
		</Item>
	);
}
export function SettingsCard() {
	const { impersonation } = useAuth();
	const { resolvedTheme, setTheme } = useTheme();
	const { lowData, setLowData } = useLowData();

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
				<ItemGroup className="grid grid-cols-1 lg:grid-cols-2">
					<Item>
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
					<Item>
						<ItemMedia variant="icon">
							<WifiOffIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Low Data Use</ItemTitle>
							<ItemDescription>
								Play videos at the lowest quality. Saved on this device.
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Switch
								checked={lowData}
								onCheckedChange={setLowData}
								aria-label="Low data use"
							/>
						</ItemActions>
					</Item>
					<Item>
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
								<Button size="sm">Send</Button>
							</FeedbackDialog>
						</ItemActions>
					</Item>
					<Item>
						<ItemMedia variant="icon">
							<KeyRoundIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Password</ItemTitle>
							<ItemDescription>
								Change the password you log in with.
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<ChangePasswordDialog>
								<Button size="sm">Change</Button>
							</ChangePasswordDialog>
						</ItemActions>
					</Item>
					<ResetOnboardingItem />
					<Item>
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
								variant="red"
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
