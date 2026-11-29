"use client";

import type { VariantProps } from "class-variance-authority";
import { CopyButton } from "@/components/copy";
import { Badge, type badgeVariants } from "@/components/ui/badge";

export function PhoneNumberBadge({
	phoneNumber,
	className,
	variant = "secondary",
}: {
	phoneNumber?: string | null;
	className?: string;
	variant?: VariantProps<typeof badgeVariants>["variant"];
}) {
	if (!phoneNumber) return null;

	return (
		<CopyButton asChild text={() => phoneNumber} label="Phone Number">
			<Badge variant={variant} className={className}>
				{phoneNumber}
			</Badge>
		</CopyButton>
	);
}

export const PhoneBadge = PhoneNumberBadge;
