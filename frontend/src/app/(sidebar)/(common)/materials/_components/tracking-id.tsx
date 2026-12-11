"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { CopyButton } from "@/components/copy";
import { Badge } from "@/components/ui/badge";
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
				<Badge variant="outline">{trackingId}</Badge>
			</CopyButton>
			<Button variant="outline" size="icon-xs" asChild>
				<a href={indiaPostUrl} target="_blank" rel="noreferrer">
					<ArrowUpRightIcon />
					<span className="sr-only">Open India Post</span>
				</a>
			</Button>
		</ButtonGroup>
	);
}
