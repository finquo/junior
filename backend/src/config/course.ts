import z from "zod";

export const CourseExpiryZod = z.enum([
	"lifetime",
	"one_month",
	"three_months",
	"six_months",
	"one_year",
	"two_years",
]);
export type CourseExpiry = z.infer<typeof CourseExpiryZod>;

const COURSE_EXPIRY_DAYS: Record<CourseExpiry, number | null> = {
	lifetime: null,
	one_month: 30,
	three_months: 90,
	six_months: 180,
	one_year: 365,
	two_years: 365 * 2,
};

export const COURSE_EXPIRY_ITEMS = [
	{ value: "lifetime", label: "Lifetime" },
	{ value: "one_month", label: "1 month" },
	{ value: "three_months", label: "3 months" },
	{ value: "six_months", label: "6 months" },
	{ value: "one_year", label: "1 year" },
	{ value: "two_years", label: "2 years" },
] as const satisfies readonly { value: CourseExpiry; label: string }[];

export const DEFAULT_PURCHASE_EXPIRY: CourseExpiry = "two_years";
export const DEFAULT_PURCHASE_EXPIRY_LABEL =
	COURSE_EXPIRY_ITEMS.find((item) => item.value === DEFAULT_PURCHASE_EXPIRY)
		?.label ?? "2 years";

export function getCourseExpiryDate(plan: CourseExpiry, from = new Date()) {
	const days = COURSE_EXPIRY_DAYS[plan];
	if (!days) return null;

	return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

export const ModuleGapZod = z.enum([
	"none",
	"one_hour",
	"one_day",
	"one_week",
	"one_month",
]);
export type ModuleGap = z.infer<typeof ModuleGapZod>;

const MODULE_GAP_MINUTES: Record<ModuleGap, number> = {
	none: 0,
	one_hour: 60,
	one_day: 60 * 24,
	one_week: 60 * 24 * 7,
	one_month: 60 * 24 * 30,
};

export const MODULE_GAP_ITEMS = [
	{ value: "none", label: "Immediately" },
	{ value: "one_hour", label: "1 hour" },
	{ value: "one_day", label: "1 day" },
	{ value: "one_week", label: "1 week" },
	{ value: "one_month", label: "1 month" },
] as const satisfies readonly { value: ModuleGap; label: string }[];

export function getModuleGapMinutes(gap: ModuleGap) {
	return MODULE_GAP_MINUTES[gap];
}
