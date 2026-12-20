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

export function MonitoringTraffic({ range }: { range: MonitoringRange }) {
	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Top Pages &amp; APIs</CardTitle>
				<CardDescription>
					Request count by normalized path ({MonitoringRanges[range]}).
				</CardDescription>
			</CardHeader>
			<CardContent>
				<LoadQuery
					label="Path traffic"
					api={api.common.monitoring.traffic.queryOptions({
						input: { range },
					})}
				>
					{(data) => {
						if (data.paths.length === 0) {
							return (
								<Empty>
									<EmptyHeader>
										<EmptyTitle>No path traffic recorded yet</EmptyTitle>
										<EmptyDescription>
											Traffic logs appear once pages or APIs are hit in this
											time range.
										</EmptyDescription>
									</EmptyHeader>
								</Empty>
							);
						}

						return (
							<ChartContainer config={chartConfig} className="h-80 w-full">
								<BarChart
									data={data.paths}
									layout="vertical"
									margin={{ left: 16 }}
								>
									<CartesianGrid horizontal={false} />
									<XAxis type="number" />
									<YAxis
										type="category"
										dataKey="path"
										width={180}
										tickLine={false}
										axisLine={false}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar dataKey="hits" fill="var(--color-hits)" radius={4} />
								</BarChart>
							</ChartContainer>
						);
					}}
				</LoadQuery>
			</CardContent>
		</Card>
	);
}
