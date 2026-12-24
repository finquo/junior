"use client";

import {
	CircleAlertIcon,
	TriangleAlertIcon,
	UserCheckIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { API_Returns } from "@/lib/api";

const staffField = {
	both: "email and phone number belong",
	phone: "phone number belongs",
	email: "email belongs",
};

/** What the database says about this buyer's email and phone. */
export function BuyerCheck({
	check,
}: {
	check?: API_Returns["core"]["purchaseOrder"]["check"];
}) {
	if (!check) return null;

	if (check.staff)
		return (
			<Alert variant="destructive">
				<CircleAlertIcon />
				<AlertTitle>Staff account</AlertTitle>
				<AlertDescription>
					This {staffField[check.staff]} to a staff account. Use another buyer
					detail.
				</AlertDescription>
			</Alert>
		);

	if (!check.accountExists)
		return (
			<Alert>
				<UserCheckIcon />
				<AlertTitle>New account</AlertTitle>
				<AlertDescription>
					No account has these details. One is created after payment when the
					cart has a course or program.
				</AlertDescription>
			</Alert>
		);

	return (
		<>
			{check.conflict && (
				<Alert variant="warning">
					<TriangleAlertIcon />
					<AlertTitle>Phone and email match different accounts</AlertTitle>
					<AlertDescription>
						The courses go to the account with this phone number.
					</AlertDescription>
				</Alert>
			)}
			{check.purchased.length > 0 && (
				<Alert variant="warning">
					<TriangleAlertIcon />
					<AlertTitle>Already owns a course in the cart</AlertTitle>
					<AlertDescription>
						{check.purchased.length} course(s) are still active on this account.
						Paying renews them.
					</AlertDescription>
				</Alert>
			)}
			<Alert>
				<UserCheckIcon />
				<AlertTitle>Existing account</AlertTitle>
				<AlertDescription>
					Found by {check.matchedBy}. The payment is added to it and no new
					account is created.
				</AlertDescription>
			</Alert>
		</>
	);
}
