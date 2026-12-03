"use client";

import { Badge } from "design/ui/badge";
import { CheckIcon, CopyIcon } from "lucide-react";
import { triedAsync } from "utils";
import { useFeedback } from "@/hooks/utils";

export function PhoneNumberBadge({
	phoneNumber,
}: {
	phoneNumber?: string | null;
}) {
	const { isPending, mutate } = useFeedback(() => {
		if (phoneNumber) triedAsync(navigator.clipboard.writeText(phoneNumber));
	}, 3000);

	if (!phoneNumber) return null;

	const Icon = isPending ? CheckIcon : CopyIcon;
	const label = isPending ? "Copied phone number" : "Copy phone number";

	return (
		<Badge
			variant="amber"
			render={<button type="button" onClick={() => mutate()} />}
			className="cursor-pointer"
		>
			{phoneNumber}
			<Icon />
			<span className="sr-only">{label}</span>
		</Badge>
	);
}
