export const pointActions = {
	videoWatched: { type: "video_watched", points: 10 },
	moduleUnlocked: { type: "module_unlocked", points: 30 },
	quizCorrect: { type: "quiz_correct", points: 5 },
	courseQuizCorrect: { type: "course_quiz_correct", points: 10 },
	pauseTry: { type: "pause_try", points: 10 },
	classAttended: { type: "class_attended", points: 50 },
	lessonQuizCorrect: { type: "lesson_quiz_correct", points: 10 },
	programCompleted: { type: "program_completed", points: 200 },
} as const;

export type PointAction = keyof typeof pointActions;

export function calculatePoints(action: PointAction) {
	return pointActions[action].points * 1;
}

export function getUtcDay(date = new Date()) {
	return date.toISOString().slice(0, 10);
}

export function getNextStreak({
	streak,
	lastActivity,
	now = new Date(),
}: {
	streak: number;
	lastActivity: Date | null;
	now?: Date;
}) {
	if (!lastActivity) return 1;

	const lastDay = getUtcDay(lastActivity);
	const today = getUtcDay(now);
	if (lastDay === today) return streak;

	const yesterday = new Date(now);
	yesterday.setUTCDate(yesterday.getUTCDate() - 1);
	if (getUtcDay(yesterday) === lastDay) return streak + 1;

	return 1;
}
