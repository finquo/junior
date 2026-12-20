import z from "zod";

export const MonitoringRanges = {
	"1h": "Last 1 hour",
	"6h": "Last 6 hours",
	"24h": "Last 24 hours",
	"7d": "Last 7 days",
} as const;

export type MonitoringRange = keyof typeof MonitoringRanges;

export const MonitoringRangeZod = z.enum(["1h", "6h", "24h", "7d"]);

export const LambdaTargets = {
	next: "Next.js Lambda",
	event: "Event Lambda",
} as const;

export type LambdaTarget = keyof typeof LambdaTargets;

export const LambdaTargetZod = z.enum(["next", "event"]);
