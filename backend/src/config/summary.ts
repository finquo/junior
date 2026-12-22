import z from "zod";

export const meetingSummarySchema = z.object({
	voiceBalance: z.object({
		teacherPercentage: z.number().min(0).max(100),
		studentPercentage: z.number().min(0).max(100),
		method: z.string(),
	}),

	participation: z.object({
		teacherQuestionCount: z.number().int().min(0),
		studentMeaningfulAnswerCount: z.number().int().min(0),
	}),

	topicsCovered: z.array(z.string()),

	highlights: z.array(z.string()),

	buzzwords: z.array(
		z.object({
			word: z.string(),
			weight: z.number().int().min(1).max(10),
		}),
	),

	learningOutcomes: z.array(z.string()),

	activitiesDone: z.array(z.string()),

	homework: z.array(z.string()),
});

export type MeetingSummary = z.infer<typeof meetingSummarySchema>;

export const lessonReportSchema = meetingSummarySchema
	.pick({
		topicsCovered: true,
		highlights: true,
		buzzwords: true,
		learningOutcomes: true,
		activitiesDone: true,
		homework: true,
	})
	.partial();

export type LessonReport = z.infer<typeof lessonReportSchema>;

export const lessonReportFields = (
	[
		"topicsCovered",
		"highlights",
		"learningOutcomes",
		"activitiesDone",
		"homework",
	] as const
).map((key) => ({
	key,
	label: key
		.replace(/([A-Z])/g, " $1")
		.replace(/^./, (char) => char.toUpperCase()),
}));
