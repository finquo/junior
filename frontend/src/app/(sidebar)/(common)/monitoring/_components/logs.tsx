"use client";

import { useQuery } from "@tanstack/react-query";
import {
	type LambdaTarget,
	LambdaTargets,
	type MonitoringRange,
} from "backend/config";
import { format } from "date-fns";
import { RefreshCwIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, refetchAPIs } from "@/hooks/api";

const LEVEL_VARIANT = {
	error: "destructive",
	warn: "warning",
	info: "secondary",
} as const;

export function MonitoringLogs({ range }: { range: MonitoringRange }) {
	const [target, setTarget] = useQueryState("target", {
		defaultValue: "next",
	});
	const [onlyErrors, setOnlyErrors] = useState(true);
	const [search, setSearch] = useState("");

	const activeTarget = (target === "event" ? "event" : "next") as LambdaTarget;

	const { data, isPending, isError, error } = useQuery(
		api.common.monitoring.logs.queryOptions({
			input: {
				target: activeTarget,
				range,
				onlyErrors,
				search: search.trim() || undefined,
			},
		}),
	);

	const refresh = () =>
		refetchAPIs([
			api.common.monitoring.logs.queryKey({
				input: {
					target: activeTarget,
					range,
					onlyErrors,
					search: search.trim() || undefined,
				},
			}),
		]);

	const events = data?.events ?? [];

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Lambda Logs &amp; Errors</CardTitle>
				<CardDescription>
					Recent errors and activity for {LambdaTargets[activeTarget]}
				</CardDescription>
				<CardAction>
					<Button
						variant="outline"
						size="sm"
						disabled={isPending}
						onClick={refresh}
					>
						{isPending ? <Spinner /> : <RefreshCwIcon />}
						Refresh
					</Button>
				</CardAction>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<Tabs value={activeTarget} onValueChange={(value) => setTarget(value)}>
					<TabsList>
						{Object.entries(LambdaTargets).map(([key, label]) => (
							<TabsTrigger key={key} value={key}>
								{label}
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>

				<Field orientation="horizontal">
					<Switch
						id="only-errors"
						checked={onlyErrors}
						onCheckedChange={setOnlyErrors}
					/>
					<FieldLabel htmlFor="only-errors">
						Errors &amp; warnings only
					</FieldLabel>
				</Field>

				<Field>
					<FieldLabel htmlFor="log-search">Filter logs</FieldLabel>
					<Input
						id="log-search"
						placeholder="Search message text..."
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</Field>

				{isError && (
					<Alert variant="destructive">
						<AlertTitle>Failed to load CloudWatch logs</AlertTitle>
						<AlertDescription>{error.message}</AlertDescription>
					</Alert>
				)}

				{!isPending && !isError && events.length === 0 && (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No log events found</EmptyTitle>
							<EmptyDescription>
								No matching entries in this time range.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}

				{events.length > 0 && (
					<ScrollArea className="h-96">
						<ItemGroup>
							{events.map((event) => (
								<Item key={event.id} variant="outline">
									<ItemContent>
										<ItemTitle>
											{format(new Date(event.timestamp), "MMM d, HH:mm:ss")}
										</ItemTitle>
										<ItemDescription className="whitespace-pre-wrap font-mono text-xs">
											{event.message}
										</ItemDescription>
									</ItemContent>
									<ItemActions>
										<Badge variant={LEVEL_VARIANT[event.level]}>
											{event.level}
										</Badge>
									</ItemActions>
								</Item>
							))}
						</ItemGroup>
					</ScrollArea>
				)}
			</CardContent>
		</Card>
	);
}
