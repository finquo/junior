"use client";

import { type MonitoringRange, MonitoringRanges } from "backend/config";
import { RefreshCwIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { MonitoringLogs } from "./_components/logs";
import { MonitoringMetrics } from "./_components/metrics";
import { MonitoringSchedules } from "./_components/schedules";
import { MonitoringTraffic } from "./_components/traffic";

export default function Page() {
	const [range, setRange] = useQueryState("range", { defaultValue: "1h" });

	const activeRange = (
		range in MonitoringRanges ? range : "1h"
	) as MonitoringRange;

	const refresh = () =>
		refetchAPIs([
			api.monitoring.metrics.queryKey({
				input: { range: activeRange },
			}),
			api.monitoring.logs.queryKey({
				input: { range: activeRange },
			}),
			api.monitoring.traffic.queryKey({
				input: { range: activeRange },
			}),
			api.monitoring.scheduler.queryKey({
				input: { range: activeRange },
			}),
		]);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>System Monitoring</FrameTitle>
				<FrameDescription>
					Traffic, errors, and logs from Lambda, RDS Postgres, and CloudFront
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						<Select
							items={MonitoringRanges}
							value={activeRange}
							onValueChange={(value) => value && setRange(value)}
						>
							<SelectTrigger size="sm" className="min-w-[160px]">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectGroup>
									{Object.entries(MonitoringRanges).map(([value, label]) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
						<Button variant="outline" size="sm" onClick={refresh}>
							<RefreshCwIcon />
							Refresh
						</Button>
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>
			<FramePanel className="space-y-4">
				<LoadQuery
					label="Monitoring metrics"
					api={api.monitoring.metrics.queryOptions({
						input: { range: activeRange },
					})}
				>
					{(data) => <MonitoringMetrics data={data} />}
				</LoadQuery>
				<MonitoringTraffic range={activeRange} />
				<MonitoringSchedules range={activeRange} />
				<MonitoringLogs range={activeRange} />
			</FramePanel>
		</Frame>
	);
}
