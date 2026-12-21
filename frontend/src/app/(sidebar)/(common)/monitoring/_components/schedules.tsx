"use client";

import { type MonitoringRange, MonitoringRanges } from "backend/config";
import { CalendarClockIcon } from "lucide-react";
import Link from "next/link";
import { BadgeGroup } from "@/components/custom/badge-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { formatDate } from "@/lib/format";

export function MonitoringSchedules({ range }: { range: MonitoringRange }) {
	return (
		<LoadQuery
			label="Reminder schedules"
			api={api.monitoring.scheduler.queryOptions({
				input: { range },
			})}
		>
			{(data) => (
				<Card size="sm">
					<CardHeader>
						<CardTitle>Reminder Schedules</CardTitle>
						<CardDescription>
							Pending upcoming reminders and reminders triggered in{" "}
							{MonitoringRanges[range].toLowerCase()}.
						</CardDescription>
						<CardAction>
							<BadgeGroup>
								<Badge variant="warning">{data.pendingCount} pending</Badge>
								<Badge variant="success">{data.ranCount} ran</Badge>
							</BadgeGroup>
						</CardAction>
					</CardHeader>
					<CardContent>
						{data.items.length === 0 ? (
							<Empty>
								<EmptyHeader>
									<EmptyTitle>No schedules in this range</EmptyTitle>
									<EmptyDescription>
										No pending or recently triggered slot reminders found.
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : (
							<ScrollArea className="h-96">
								<ItemGroup>
									{data.items.map((item) => (
										<Item key={item.name} variant="outline">
											<ItemMedia variant="icon">
												<CalendarClockIcon />
											</ItemMedia>
											<ItemContent>
												<ItemTitle>
													<Button variant="link" asChild>
														<Link href={`/slots/${item.slotId}` as "/"}>
															{formatDate(new Date(item.fireAt), {
																month: "short",
																day: "numeric",
																hour: "numeric",
																minute: "2-digit",
															})}
														</Link>
													</Button>
												</ItemTitle>
											</ItemContent>
											<ItemActions>
												<Badge
													variant={
														item.status === "pending" ? "warning" : "success"
													}
												>
													{item.status === "pending" ? "Pending" : "Ran"}
												</Badge>
											</ItemActions>
										</Item>
									))}
								</ItemGroup>
							</ScrollArea>
						)}
					</CardContent>
				</Card>
			)}
		</LoadQuery>
	);
}
