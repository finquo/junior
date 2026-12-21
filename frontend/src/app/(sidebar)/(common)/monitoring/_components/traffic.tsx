"use client";

import { type MonitoringRange, MonitoringRanges } from "backend/config";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
	Card,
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
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";

const chartConfig = {
	hits: {
		label: "Requests",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

function PathTrafficCard({
	title,
	description,
	paths,
}: {
	title: string;
	description: string;
	paths: { path: string; hits: number }[];
}) {
	const chartHeight = Math.max(240, paths.length * 36);

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				{paths.length === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No traffic recorded yet</EmptyTitle>
							<EmptyDescription>
								Requests will appear here once hit in this time range.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<ChartContainer
						config={chartConfig}
						className="aspect-auto w-full"
						style={{ height: chartHeight }}
					>
						<BarChart
							data={paths}
							layout="vertical"
							margin={{ left: 8, right: 16 }}
						>
							<CartesianGrid horizontal={false} />
							<XAxis type="number" />
							<YAxis
								type="category"
								dataKey="path"
								width={220}
								tickLine={false}
								axisLine={false}
							/>
							<ChartTooltip content={<ChartTooltipContent />} />
							<Bar dataKey="hits" fill="var(--color-hits)" radius={4} />
						</BarChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

export function MonitoringTraffic({ range }: { range: MonitoringRange }) {
	const rangeLabel = MonitoringRanges[range];

	return (
		<LoadQuery
			label="Path traffic"
			api={api.monitoring.traffic.queryOptions({
				input: { range },
			})}
		>
			{(data) => {
				const websitePaths = data.paths.filter(
					(item) => !item.path.startsWith("/api"),
				);
				const apiPaths = data.paths.filter((item) =>
					item.path.startsWith("/api"),
				);

				return (
					<>
						<PathTrafficCard
							title="Website Pages"
							description={`Page requests by normalized path (${rangeLabel}).`}
							paths={websitePaths}
						/>
						<PathTrafficCard
							title="API Endpoints"
							description={`API requests by normalized path (${rangeLabel}).`}
							paths={apiPaths}
						/>
					</>
				);
			}}
		</LoadQuery>
	);
}
