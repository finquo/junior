"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { CopyButton } from "@/components/copy";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

const indiaPostUrl = "https://www.indiapost.gov.in";

export function MaterialTrackingId({
	trackingId,
}: {
	trackingId?: string | null;
}) {
	if (!trackingId) return null;

	return (
		<ButtonGroup>
			<CopyButton asChild text={() => trackingId} label="Tracking ID">
				<Button variant="outline" size="sm">
					{trackingId}
				</Button>
			</CopyButton>
			<Button variant="outline" size="icon-sm" asChild>
				<a href={indiaPostUrl} target="_blank" rel="noreferrer">
					<ArrowUpRightIcon />
					<span className="sr-only">Open India Post</span>
				</a>
			</Button>
		</ButtonGroup>
	);
}
