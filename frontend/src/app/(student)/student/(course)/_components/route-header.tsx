"use client";

import { Button } from "design/ui/button";
import { Card, CardContent } from "design/ui/card";
import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

export function CourseRouteHeader({
	backHref,
	backLabel,
	openHref,
	openLabel,
}: {
	backHref: Route;
	backLabel: string;
	openHref: Route;
	openLabel: string;
}) {
	return (
		<Card size="sm">
			<CardContent className="flex items-center justify-between gap-2">
				<Button size="sm" variant="neutral" render={<Link href={backHref} />}>
					<ArrowLeftIcon />
					{backLabel}
				</Button>
				<Button size="sm" variant="teal" render={<Link href={openHref} />}>
					<ArrowUpRightIcon />
					{openLabel}
				</Button>
			</CardContent>
		</Card>
	);
}
