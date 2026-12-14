import { z } from "zod";

export const ProgramMaterialZod = z.object({
	id: z.string(),
	name: z.string().trim().min(1, "Name is required"),
	lessons: z.array(z.string()),
});

export type ProgramMaterial = z.infer<typeof ProgramMaterialZod>;

export const StudentLessonRescheduleZod = z.object({
	lessonId: z.string(),
	timestamp: z.string(),
});

export type StudentLessonReschedule = z.infer<
	typeof StudentLessonRescheduleZod
>;

export type ProjectedLessonSlot = {
	lessonId: string | null;
	startTime: Date | string;
	status?: string;
};

export type ProjectedLessonItem<T extends { id: string }> = {
	lesson: T;
	position: number;
	date: Date | null;
	source: "slot" | "rescheduled" | "projected" | null;
	slotStatus?: string;
	outOfOrder: boolean;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function toValidDate(value: Date | string | null | undefined): Date | null {
	if (!value) return null;
	const parsed = value instanceof Date ? value : new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function projectLessonSchedule<T extends { id: string }>({
	lessons,
	startAt,
	slots = [],
	rescheduled = [],
}: {
	lessons: T[];
	startAt: Date | string | null | undefined;
	slots?: ProjectedLessonSlot[];
	rescheduled?: StudentLessonReschedule[] | null;
}): ProjectedLessonItem<T>[] {
	const slotByLesson = new Map<string, ProjectedLessonSlot>();
	for (const slot of slots) {
		if (!slot.lessonId) continue;
		const existing = slotByLesson.get(slot.lessonId);
		if (!existing) {
			slotByLesson.set(slot.lessonId, slot);
			continue;
		}
		const existingTime = toValidDate(existing.startTime)?.getTime() ?? 0;
		const nextTime = toValidDate(slot.startTime)?.getTime() ?? 0;
		if (nextTime >= existingTime) {
			slotByLesson.set(slot.lessonId, slot);
		}
	}

	const overrideByLesson = new Map<string, Date>();
	for (const entry of rescheduled ?? []) {
		const parsed = toValidDate(entry.timestamp);
		if (parsed) {
			overrideByLesson.set(entry.lessonId, parsed);
		}
	}

	let prevDate: Date | null = null;
	const startDate = toValidDate(startAt);

	return lessons.map((lesson, index) => {
		const slot = slotByLesson.get(lesson.id);
		if (slot) {
			const slotDate = toValidDate(slot.startTime);
			const outOfOrder = Boolean(
				slotDate && prevDate && slotDate.getTime() < prevDate.getTime(),
			);
			if (slotDate) prevDate = slotDate;
			return {
				lesson,
				position: index + 1,
				date: slotDate,
				source: slotDate ? "slot" : null,
				slotStatus: slot.status,
				outOfOrder,
			};
		}

		const override = overrideByLesson.get(lesson.id);
		const fallbackDate =
			index === 0
				? startDate
				: prevDate
					? new Date(prevDate.getTime() + WEEK_MS)
					: null;
		const date = override ?? fallbackDate;
		const source = override ? "rescheduled" : date ? "projected" : null;
		const outOfOrder = Boolean(
			date && prevDate && date.getTime() < prevDate.getTime(),
		);
		if (date) prevDate = date;

		return {
			lesson,
			position: index + 1,
			date,
			source,
			outOfOrder,
		};
	});
}
