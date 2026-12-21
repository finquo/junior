import {
	CloudFrontClient,
	ListDistributionsCommand,
} from "@aws-sdk/client-cloudfront";
import {
	CloudWatchClient,
	GetMetricDataCommand,
	type MetricDataQuery,
	type MetricDataResult,
} from "@aws-sdk/client-cloudwatch";
import {
	CloudWatchLogsClient,
	FilterLogEventsCommand,
	GetQueryResultsCommand,
	StartQueryCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
	GetScheduleCommand,
	ListSchedulesCommand,
	SchedulerClient,
} from "@aws-sdk/client-scheduler";
import { AWS_REGION, ENVIRONMENT } from "@/aws/config";
import type { LambdaTarget, MonitoringRange } from "@/config/monitoring";

const RANGE_CONFIG: Record<
	MonitoringRange,
	{ durationMs: number; periodSeconds: number }
> = {
	"1h": { durationMs: 60 * 60 * 1000, periodSeconds: 60 },
	"6h": { durationMs: 6 * 60 * 60 * 1000, periodSeconds: 300 },
	"24h": { durationMs: 24 * 60 * 60 * 1000, periodSeconds: 900 },
	"7d": { durationMs: 7 * 24 * 60 * 60 * 1000, periodSeconds: 3600 },
};

const cw = new CloudWatchClient({ region: AWS_REGION });
// CloudFront publishes metrics exclusively to us-east-1.
const cwUsEast = new CloudWatchClient({ region: "us-east-1" });
const cf = new CloudFrontClient({ region: "us-east-1" });
const cwLogs = new CloudWatchLogsClient({ region: AWS_REGION });
const scheduler = new SchedulerClient({ region: AWS_REGION });

let cachedDistributionId: string | null | undefined;

async function getDistributionId() {
	if (cachedDistributionId !== undefined) return cachedDistributionId;

	try {
		const domain = process.env.DOMAIN_NAME;
		const res = await cf.send(new ListDistributionsCommand({}));
		const items = res.DistributionList?.Items ?? [];
		const match =
			items.find((d) => domain && d.Aliases?.Items?.includes(domain)) ??
			items.find((d) => d.Comment === "finquo-junior");
		cachedDistributionId = match?.Id ?? null;
	} catch {
		cachedDistributionId = null;
	}

	return cachedDistributionId;
}

const metricQuery = (
	id: string,
	namespace: string,
	metricName: string,
	dimensions: { Name: string; Value: string }[],
	stat: "Sum" | "Average",
	period: number,
): MetricDataQuery => ({
	Id: id,
	MetricStat: {
		Metric: {
			Namespace: namespace,
			MetricName: metricName,
			Dimensions: dimensions,
		},
		Period: period,
		Stat: stat,
	},
});

const toSeriesMap = (results: MetricDataResult[]) => {
	const map = new Map<string, { timestamp: number; value: number }[]>();
	for (const result of results) {
		if (!result.Id) continue;
		const timestamps = result.Timestamps ?? [];
		const values = result.Values ?? [];
		const points = timestamps
			.map((ts, index) => ({
				timestamp: ts.getTime(),
				value: values[index] ?? 0,
			}))
			.sort((a, b) => a.timestamp - b.timestamp);
		map.set(result.Id, points);
	}
	return map;
};

const sumOf = (points: { value: number }[] = []) =>
	points.reduce((acc, point) => acc + point.value, 0);

const avgOf = (points: { value: number }[] = []) =>
	points.length === 0 ? 0 : sumOf(points) / points.length;

function mergeSeries(
	seriesMap: Map<string, { timestamp: number; value: number }[]>,
	keys: string[],
) {
	const byTimestamp = new Map<number, Record<string, number>>();
	for (const key of keys) {
		for (const point of seriesMap.get(key) ?? []) {
			const row = byTimestamp.get(point.timestamp) ?? {
				timestamp: point.timestamp,
			};
			row[key] = point.value;
			byTimestamp.set(point.timestamp, row);
		}
	}
	return [...byTimestamp.values()].sort(
		(a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0),
	);
}

export async function getMonitoringMetrics(range: MonitoringRange) {
	const { durationMs, periodSeconds } = RANGE_CONFIG[range];
	const endTime = new Date();
	const startTime = new Date(endTime.getTime() - durationMs);

	const nextFn = `finquo-junior-next-${ENVIRONMENT}`;
	const eventFn = `finquo-junior-event-${ENVIRONMENT}`;
	const dbId = `finquo-junior-db-${ENVIRONMENT}`;
	const distributionId = await getDistributionId();

	const regionalQueries: MetricDataQuery[] = [
		metricQuery(
			"nextInvocations",
			"AWS/Lambda",
			"Invocations",
			[{ Name: "FunctionName", Value: nextFn }],
			"Sum",
			periodSeconds,
		),
		metricQuery(
			"nextErrors",
			"AWS/Lambda",
			"Errors",
			[{ Name: "FunctionName", Value: nextFn }],
			"Sum",
			periodSeconds,
		),
		metricQuery(
			"nextDuration",
			"AWS/Lambda",
			"Duration",
			[{ Name: "FunctionName", Value: nextFn }],
			"Average",
			periodSeconds,
		),
		metricQuery(
			"eventInvocations",
			"AWS/Lambda",
			"Invocations",
			[{ Name: "FunctionName", Value: eventFn }],
			"Sum",
			periodSeconds,
		),
		metricQuery(
			"eventErrors",
			"AWS/Lambda",
			"Errors",
			[{ Name: "FunctionName", Value: eventFn }],
			"Sum",
			periodSeconds,
		),
		metricQuery(
			"eventDuration",
			"AWS/Lambda",
			"Duration",
			[{ Name: "FunctionName", Value: eventFn }],
			"Average",
			periodSeconds,
		),
		metricQuery(
			"dbCpu",
			"AWS/RDS",
			"CPUUtilization",
			[{ Name: "DBInstanceIdentifier", Value: dbId }],
			"Average",
			periodSeconds,
		),
		metricQuery(
			"dbConnections",
			"AWS/RDS",
			"DatabaseConnections",
			[{ Name: "DBInstanceIdentifier", Value: dbId }],
			"Average",
			periodSeconds,
		),
		metricQuery(
			"dbFreeMemory",
			"AWS/RDS",
			"FreeableMemory",
			[{ Name: "DBInstanceIdentifier", Value: dbId }],
			"Average",
			periodSeconds,
		),
	];

	const cfQueries: MetricDataQuery[] = distributionId
		? [
				metricQuery(
					"cfRequests",
					"AWS/CloudFront",
					"Requests",
					[
						{ Name: "DistributionId", Value: distributionId },
						{ Name: "Region", Value: "Global" },
					],
					"Sum",
					periodSeconds,
				),
				metricQuery(
					"cfBytes",
					"AWS/CloudFront",
					"BytesDownloaded",
					[
						{ Name: "DistributionId", Value: distributionId },
						{ Name: "Region", Value: "Global" },
					],
					"Sum",
					periodSeconds,
				),
				metricQuery(
					"cf4xx",
					"AWS/CloudFront",
					"4xxErrorRate",
					[
						{ Name: "DistributionId", Value: distributionId },
						{ Name: "Region", Value: "Global" },
					],
					"Average",
					periodSeconds,
				),
				metricQuery(
					"cf5xx",
					"AWS/CloudFront",
					"5xxErrorRate",
					[
						{ Name: "DistributionId", Value: distributionId },
						{ Name: "Region", Value: "Global" },
					],
					"Average",
					periodSeconds,
				),
			]
		: [];

	const [regionalRes, cfRes] = await Promise.all([
		cw.send(
			new GetMetricDataCommand({
				StartTime: startTime,
				EndTime: endTime,
				MetricDataQueries: regionalQueries,
			}),
		),
		cfQueries.length > 0
			? cwUsEast.send(
					new GetMetricDataCommand({
						StartTime: startTime,
						EndTime: endTime,
						MetricDataQueries: cfQueries,
					}),
				)
			: Promise.resolve({ MetricDataResults: [] }),
	]);

	const regionalMap = toSeriesMap(regionalRes.MetricDataResults ?? []);
	const cfMap = toSeriesMap(cfRes.MetricDataResults ?? []);

	return {
		environment: ENVIRONMENT,
		range,
		cloudfrontConfigured: Boolean(distributionId),
		summary: {
			lambda: {
				nextInvocations: sumOf(regionalMap.get("nextInvocations")),
				nextErrors: sumOf(regionalMap.get("nextErrors")),
				nextAvgDurationMs: Math.round(avgOf(regionalMap.get("nextDuration"))),
				eventInvocations: sumOf(regionalMap.get("eventInvocations")),
				eventErrors: sumOf(regionalMap.get("eventErrors")),
				eventAvgDurationMs: Math.round(avgOf(regionalMap.get("eventDuration"))),
			},
			db: {
				avgCpuPercent: Number(avgOf(regionalMap.get("dbCpu")).toFixed(1)),
				avgConnections: Number(
					avgOf(regionalMap.get("dbConnections")).toFixed(1),
				),
				freeableMemoryMb: Math.round(
					avgOf(regionalMap.get("dbFreeMemory")) / (1024 * 1024),
				),
			},
			cloudfront: {
				requests: sumOf(cfMap.get("cfRequests")),
				bytesDownloaded: sumOf(cfMap.get("cfBytes")),
				avg4xxRate: Number(avgOf(cfMap.get("cf4xx")).toFixed(2)),
				avg5xxRate: Number(avgOf(cfMap.get("cf5xx")).toFixed(2)),
			},
		},
		series: {
			lambda: mergeSeries(regionalMap, [
				"nextInvocations",
				"nextErrors",
				"eventInvocations",
				"eventErrors",
			]),
			db: mergeSeries(regionalMap, ["dbCpu", "dbConnections"]),
			cloudfront: mergeSeries(cfMap, ["cfRequests", "cf4xx", "cf5xx"]),
		},
	};
}

function classifyLevel(message: string): "error" | "warn" | "info" {
	if (/ERROR|FATAL|Exception|Unhandled/i.test(message)) return "error";
	if (/WARN/i.test(message)) return "warn";
	return "info";
}

export async function getLambdaLogs({
	target,
	range,
	onlyErrors,
	search,
	limit = 100,
}: {
	target: LambdaTarget;
	range: MonitoringRange;
	onlyErrors: boolean;
	search?: string;
	limit?: number;
}) {
	const { durationMs } = RANGE_CONFIG[range];
	const endTime = Date.now();
	const startTime = endTime - durationMs;
	const logGroupName = `/aws/lambda/finquo-junior-${target}-${ENVIRONMENT}`;

	const trimmedSearch = search?.trim();
	const filterPattern = trimmedSearch
		? `"${trimmedSearch.replace(/"/g, "")}"`
		: onlyErrors
			? "?ERROR ?FATAL ?Exception ?WARN"
			: undefined;

	const res = await cwLogs.send(
		new FilterLogEventsCommand({
			logGroupName,
			startTime,
			endTime,
			limit,
			filterPattern,
		}),
	);

	const events = (res.events ?? [])
		.map((event) => {
			const message = (event.message ?? "").trim();
			return {
				id: event.eventId ?? `${event.timestamp}-${event.logStreamName}`,
				timestamp: event.timestamp ?? 0,
				message,
				level: classifyLevel(message),
				logStreamName: event.logStreamName ?? "",
			};
		})
		.filter((event) => (!onlyErrors ? true : event.level !== "info"))
		.sort((a, b) => b.timestamp - a.timestamp);

	return {
		logGroup: logGroupName,
		events,
	};
}

export async function getPathTraffic(range: MonitoringRange) {
	const { durationMs } = RANGE_CONFIG[range];
	const endTime = Math.floor(Date.now() / 1000);
	const startTime = Math.floor((Date.now() - durationMs) / 1000);
	const logGroupName = `/aws/lambda/finquo-junior-next-${ENVIRONMENT}`;

	const started = await cwLogs.send(
		new StartQueryCommand({
			logGroupName,
			startTime,
			endTime,
			queryString:
				"fields path | filter traffic = 1 | stats count() as hits by path | sort hits desc | limit 20",
		}),
	);

	if (!started.queryId) {
		return { logGroup: logGroupName, paths: [] };
	}

	const deadline = Date.now() + 10_000;
	while (Date.now() < deadline) {
		const result = await cwLogs.send(
			new GetQueryResultsCommand({ queryId: started.queryId }),
		);

		if (result.status === "Complete") {
			const paths = (result.results ?? [])
				.map((row) => {
					const path =
						row.find((cell) => cell.field === "path")?.value ?? "unknown";
					const hits = Number(
						row.find((cell) => cell.field === "hits")?.value ?? 0,
					);
					return { path, hits };
				})
				.filter((item) => item.hits > 0);

			return { logGroup: logGroupName, paths };
		}

		if (
			result.status === "Failed" ||
			result.status === "Cancelled" ||
			result.status === "Timeout"
		) {
			throw new Error(`Logs Insights query ${result.status.toLowerCase()}`);
		}

		await new Promise((resolve) => setTimeout(resolve, 400));
	}

	throw new Error("Logs Insights query timed out");
}

export async function getSchedulerStats(range: MonitoringRange) {
	const { durationMs } = RANGE_CONFIG[range];
	const now = Date.now();
	const startTime = now - durationMs;

	const summaries: { name: string; state: string }[] = [];
	let nextToken: string | undefined;

	do {
		const res = await scheduler.send(
			new ListSchedulesCommand({
				NamePrefix: "slot-reminder-",
				MaxResults: 100,
				NextToken: nextToken,
			}),
		);
		for (const item of res.Schedules ?? []) {
			if (!item.Name) continue;
			summaries.push({
				name: item.Name,
				state: item.State ?? "ENABLED",
			});
		}
		nextToken = res.NextToken;
	} while (nextToken && summaries.length < 200);

	const details = await Promise.all(
		summaries.map(async (item) => {
			try {
				const detail = await scheduler.send(
					new GetScheduleCommand({ Name: item.name }),
				);
				const match = detail.ScheduleExpression?.match(
					/^at\((\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})\)$/,
				);
				const fireAt = match?.[1] ? new Date(`${match[1]}Z`).getTime() : null;
				return {
					name: item.name,
					slotId: item.name.replace(/^slot-reminder-/, ""),
					state: item.state,
					fireAt,
				};
			} catch {
				return null;
			}
		}),
	);

	const valid = details.filter(
		(d): d is NonNullable<typeof d> & { fireAt: number } =>
			d !== null && d.fireAt !== null,
	);

	const pending = valid
		.filter((d) => d.fireAt > now && d.state === "ENABLED")
		.sort((a, b) => a.fireAt - b.fireAt);

	const ran = valid
		.filter((d) => d.fireAt <= now && d.fireAt >= startTime)
		.sort((a, b) => b.fireAt - a.fireAt);

	return {
		pendingCount: pending.length,
		ranCount: ran.length,
		totalCount: valid.length,
		items: [
			...pending.map((d) => ({ ...d, status: "pending" as const })),
			...ran.map((d) => ({ ...d, status: "ran" as const })),
		],
	};
}
