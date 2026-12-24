"use client";

import { TrashIcon } from "lucide-react";
import type React from "react";
import { sileo as toast } from "sileo";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { api, refetchAPIs } from "@/hooks/api";
import { MutationButton } from "@/hooks/button";

export function DeletePaymentDialog({
	id,
	children,
}: {
	id: string;
	children: React.ReactElement;
}) {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete this payment link?</AlertDialogTitle>
					<AlertDialogDescription>
						The link stops working right away. This cannot be undone. Paid
						payments can't be deleted.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<MutationButton
						api={api.core.purchaseOrder.delete.mutationOptions({
							onSuccess: () => {
								refetchAPIs([
									api.core.purchaseOrder.list.queryKey({
										input: { type: "custom" },
									}),
								]);
								toast.success({ title: "Payment link deleted" });
							},
							onError: (error) => {
								toast.error({ title: error.message || "Failed to delete" });
							},
						})}
						mutate={(mutate) => (
							<AlertDialogAction
								variant="destructive"
								onClick={() => mutate({ id })}
							>
								<TrashIcon />
								Delete
							</AlertDialogAction>
						)}
						isPending={
							<AlertDialogAction variant="destructive">
								<TrashIcon />
								Deleting
							</AlertDialogAction>
						}
					/>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
