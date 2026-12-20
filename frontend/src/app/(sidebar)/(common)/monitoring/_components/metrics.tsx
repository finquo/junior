"use client";

import { format } from "date-fns";
import {
	ActivityIcon,
	AlertTriangleIcon,
	DatabaseIcon,
	GlobeIcon,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import type { API_Returns } from "@/lib/api";

type MetricsData = NonNullable<
	API_Returns["common"]["monitoring"]["metrics"]
>;

const lambdaChartConfig = {
	nextInvocations: { label: "Next Invocations", color: "var(--chart-1)" },
	eventInvocations: { label: "Event Invocations", color: "var(--chart-2)" },
	nextErrors: { label: "Next Errors", color: "var(--destructive)" },
	eventErrors: { label: "Event Errors", color: "var(--chart-4)" },
} satisfies ChartConfig;

const dbChartConfig = {
	dbCpu: { label: "CPU %", color: "var(--chart-1)" },
	dbConnections: { label: "Connections", color: "var(--chart-2)" },
} satisfies ChartConfig;

const cfChartConfig = {
	cfRequests: { label: "Requests", color: "var(--chart-1)" },
	cf4xx: { label: "4xx %", color: "var(--chart-4)" },
	cf5xx: { label: "5xx %", color: "var(--destructive)" },
} satisfies ChartConfig;

function formatTick(timestamp: number) {
	return format(new Date(timestamp), "HH:mm");
}

function formatBytes(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	if (bytes < 1024 * 1024 * 1024) {
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}
	return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function MonitoringMetrics({ data }: { data: MetricsData }) {
	const { summary, series, cloudfrontConfigured, environment } = data;
	const totalLambdaErrors =
		summary.lambda.nextErrors + summary.lambda.eventErrors;

	return (
		<>
			<ItemGroup>
				<Item variant="outline">
					<ItemMedia variant="icon">
						<ActivityIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							Lambda ({environment}) —{" "}
							{(
								summary.lambda.nextInvocations +
								summary.lambda.eventInvocations
							).toLocaleString()}{" "}
							invocations
						</ItemTitle>
						<ItemDescription>
							Next: {summary.lambda.nextInvocations.toLocaleString()} (
							{summary.lambda.nextAvgDurationMs}ms avg) · Event:{" "}
							{summary.lambda.eventInvocations.toLocaleString()} (
							{summary.lambda.eventAvgDurationMs}ms avg)
						</ItemDescription>
					</ItemContent>
					<Badge variant={totalLambdaErrors > 0 ? "destructive" : "success"}>
						{totalLambdaErrors} errors
					</Badge>
				</Item>

				<Item variant="outline">
					<ItemMedia variant="icon">
						<DatabaseIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							RDS Postgres — {summary.db.avgCpuPercent}% CPU
						</ItemTitle>
						<ItemDescription>
							{summary.db.avgConnections} avg connections ·{" "}
							{summary.db.freeableMemoryMb} MB freeable memory
						</ItemDescription>
					</ItemContent>
					<Badge
						variant={summary.db.avgCpuPercent > 80 ? "destructive" : "secondary"}
					>
						{summary.db.avgConnections} conn
					</Badge>
				</Item>

				<Item variant="outline">
					<ItemMedia variant="icon">
						<GlobeIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							CloudFront — {summary.cloudfront.requests.toLocaleString()}{" "}
							requests
						</ItemTitle>
						<ItemDescription>
							{formatBytes(summary.cloudfront.bytesDownloaded)} served ·{" "}
							{summary.cloudfront.avg4xxRate}% 4xx ·{" "}
							{summary.cloudfront.avg5xxRate}% 5xx
						</ItemDescription>
					</ItemContent>
					<Badge
						variant={
							summary.cloudfront.avg5xxRate > 1 ? "destructive" : "secondary"
						}
					>
						{summary.cloudfront.avg5xxRate}% 5xx
					</Badge>
				</Item>
			</ItemGroup>

			{!cloudfrontConfigured && (
				<Alert>
					<AlertTriangleIcon />
					<AlertTitle>CloudFront distribution ID not set</AlertTitle>
					<AlertDescription>
						Set CLOUDFRONT_DISTRIBUTION_ID in your environment (automatically
						injected in AWS via Terraform) to view CloudFront traffic and error
						rates.
					</AlertDescription>
				</Alert>
			)}

			<Card size="sm">
				<CardHeader>
					<CardTitle>Lambda Traffic &amp; Errors</CardTitle>
					<CardDescription>
						Invocations and errors across Next.js and Event Lambdas.
					</CardDescription>
					<CardAction>
						<Badge variant="outline">{environment}</Badge>
					</CardAction>
				</CardHeader>
				<CardContent>
					<ChartContainer config={lambdaChartConfig} className="h-64 w-full">
						<AreaChart data={series.lambda}>
							<CartesianGrid vertical={false} />
							<XAxis dataKey="timestamp" tickFormatter={formatTick} />
							<YAxis />
							<ChartTooltip
								content={
									<ChartTooltipContent
										labelFormatter={(_value, payload) => {
											const ts = payload?.[0]?.payload?.timestamp;
											return ts ? format(new Date(Number(ts)), "PP p") : "";
										}}
									/>
								}
							/>
							<Area
								type="monotone"
								dataKey="nextInvocations"
								stroke="var(--color-nextInvocations)"
								fill="var(--color-nextInvocations)"
								fillOpacity={0.15}
							/>
							<Area
								type="monotone"
								dataKey="eventInvocations"
								stroke="var(--color-eventInvocations)"
								fill="var(--color-eventInvocations)"
								fillOpacity={0.15}
							/>
							<Area
								type="monotone"
								dataKey="nextErrors"
								stroke="var(--color-nextErrors)"
								fill="var(--color-nextErrors)"
								fillOpacity={0.25}
							/>
							<Area
								type="monotone"
								dataKey="eventErrors"
								stroke="var(--color-eventErrors)"
								fill="var(--color-eventErrors)"
								fillOpacity={0.25}
							/>
						</AreaChart>
					</ChartContainer>
				</CardContent>
			</Card>

			<Card size="sm">
				<CardHeader>
					<CardTitle>RDS Postgres Health</CardTitle>
					<CardDescription>
						CPU utilization (%) and active database connections.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ChartContainer config={dbChartConfig} className="h-64 w-full">
						<AreaChart data={series.db}>
							<CartesianGrid vertical={false} />
							<XAxis dataKey="timestamp" tickFormatter={formatTick} />
							<YAxis />
							<ChartTooltip
								content={
									<ChartTooltipContent
										labelFormatter={(_value, payload) => {
											const ts = payload?.[0]?.payload?.timestamp;
											return ts ? format(new Date(Number(ts)), "PP p") : "";
										}}
									/>
								}
							/>
							<Area
								type="monotone"
								dataKey="dbCpu"
								stroke="var(--color-dbCpu)"
								fill="var(--color-dbCpu)"
								fillOpacity={0.15}
							/>
							<Area
								type="monotone"
								dataKey="dbConnections"
								stroke="var(--color-dbConnections)"
								fill="var(--color-dbConnections)"
								fillOpacity={0.15}
							/>
						</AreaChart>
					</ChartContainer>
				</CardContent>
			</Card>

			{cloudfrontConfigured && (
				<Card size="sm">
					<CardHeader>
						<CardTitle>CloudFront Traffic &amp; Errors</CardTitle>
						<CardDescription>
							Total requests and 4xx/5xx error rates (from us-east-1).
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ChartContainer config={cfChartConfig} className="h-64 w-full">
							<AreaChart data={series.cloudfront}>
								<CartesianGrid vertical={false} />
								<XAxis dataKey="timestamp" tickFormatter={formatTick} />
								<YAxis />
								<ChartTooltip
									content={
										<ChartTooltipContent
											labelFormatter={(_value, payload) => {
												const ts = payload?.[0]?.payload?.timestamp;
												return ts ? format(new Date(Number(ts)), "PP p") : "";
											}}
										/>
									}
								/>
								<Area
									type="monotone"
									dataKey="cfRequests"
									stroke="var(--color-cfRequests)"
									fill="var(--color-cfRequests)"
									fillOpacity={0.15}
								/>
								<Area
									type="monotone"
									dataKey="cf4xx"
									stroke="var(--color-cf4xx)"
									fill="var(--color-cf4xx)"
									fillOpacity={0.2}
								/>
								<Area
									type="monotone"
									dataKey="cf5xx"
									stroke="var(--color-cf5xx)"
									fill="var(--color-cf5xx)"
									fillOpacity={0.25}
								/>
							</AreaChart>
						</ChartContainer>
					</CardContent>
				</Card>
			)}
		</>
	);
}
