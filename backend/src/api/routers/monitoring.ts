import z from "zod";
import {
	getLambdaLogs,
	getMonitoringMetrics,
	getPathTraffic,
	getSchedulerStats,
} from "@/aws/monitoring";
import { LambdaTargetZod, MonitoringRangeZod } from "@/config/monitoring";
import { getRolesProcedure, tryAPI } from "../procedure";

export const monitoringRouter = {
	metrics: getRolesProcedure(["admin"])
		.input(z.object({ range: MonitoringRangeZod.default("1h") }))
		.handler(({ input }) =>
			tryAPI("aws-cloudwatch-metrics", getMonitoringMetrics(input.range)),
		),
	logs: getRolesProcedure(["admin"])
		.input(
			z.object({
				target: LambdaTargetZod.default("next"),
				range: MonitoringRangeZod.default("1h"),
				onlyErrors: z.boolean().default(true),
				search: z.string().optional(),
			}),
		)
		.handler(({ input }) =>
			tryAPI("aws-cloudwatch-logs", getLambdaLogs(input)),
		),
	traffic: getRolesProcedure(["admin"])
		.input(z.object({ range: MonitoringRangeZod.default("1h") }))
		.handler(({ input }) =>
			tryAPI("aws-cloudwatch-traffic", getPathTraffic(input.range)),
		),
	scheduler: getRolesProcedure(["admin"])
		.input(z.object({ range: MonitoringRangeZod.default("1h") }))
		.handler(({ input }) =>
			tryAPI("aws-scheduler-stats", getSchedulerStats(input.range)),
		),
};
