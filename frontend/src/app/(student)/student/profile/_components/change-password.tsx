"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "design/ui/field";
import { Spinner } from "design/ui/spinner";
import { toast } from "design/ui/toast";
import { useState } from "react";
import { authClient } from "@/hooks/auth";
import { PasswordField } from "../../../login/_components/password-field";

export function ChangePasswordDialog({
	children,
}: {
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");

	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			const { error } = await authClient.changePassword({
				currentPassword,
				newPassword,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			toast.add({ title: "Password changed", type: "success" });
			setOpen(false);
		},
	});

	const canSubmit = Boolean(currentPassword) && newPassword.length >= 8;

	function handleOpenChange(next: boolean) {
		setOpen(next);
		setCurrentPassword("");
		setNewPassword("");
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={children} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Change password</DialogTitle>
					<DialogDescription>
						Type your current password, then pick a new one.
					</DialogDescription>
				</DialogHeader>
				<form
					noValidate
					onSubmit={(e) => {
						e.preventDefault();
						if (canSubmit) mutate();
					}}
				>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="current-password">
								Current password
							</FieldLabel>
							<PasswordField
								id="current-password"
								autoComplete="current-password"
								value={currentPassword}
								onChange={setCurrentPassword}
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="new-password">New password</FieldLabel>
							<PasswordField
								id="new-password"
								autoComplete="new-password"
								value={newPassword}
								onChange={setNewPassword}
							/>
							<FieldDescription>At least 8 characters.</FieldDescription>
						</Field>
						<DialogFooter>
							<Button
								variant="neutral"
								onClick={() => handleOpenChange(false)}
								disabled={isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={!canSubmit || isPending}>
								{isPending && <Spinner />}
								Change password
							</Button>
						</DialogFooter>
					</FieldGroup>
				</form>
			</DialogContent>
		</Dialog>
	);
}
