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

export function DeleteCouponDialog({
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
					<AlertDialogTitle>Delete this coupon?</AlertDialogTitle>
					<AlertDialogDescription>
						Its files are deleted too. This cannot be undone. A coupon that was
						already used can't be deleted, turn it off instead.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<MutationButton
						api={api.core.coupon.delete.mutationOptions({
							onSuccess: () => {
								refetchAPIs([api.core.coupon.list.queryKey()]);
								toast.success({ title: "Coupon deleted" });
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
