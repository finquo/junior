"use client";

import { useQuery } from "@tanstack/react-query";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { ItemGroup } from "design/ui/item";
import { api } from "@/hooks/api";
import { PastSlotItem } from "../program/_components/program-schedule";

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

export function RecentClassCard() {
	const { data: slots = [] } = useQuery(api.student.getSlots.queryOptions());

	const recent = slots
		.filter((slot) => slot.status === "attended")
		.sort(
			(a, b) =>
				new Date(b.expectedEndTime).getTime() -
				new Date(a.expectedEndTime).getTime(),
		)[0];

	if (!recent) return null;
	if (Date.now() - new Date(recent.expectedEndTime).getTime() > TWO_DAYS)
		return null;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Recent class</CardTitle>
				<CardDescription>Your last attended lesson</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<PastSlotItem slot={recent} />
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
