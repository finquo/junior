export const maxStreakMultiplier = 10;

export const pointActions = {
	videoWatched: { type: "video_watched", points: 10 },
	moduleUnlocked: { type: "module_unlocked", points: 30 },
	quizCorrect: { type: "quiz_correct", points: 5 },
} as const;

export type PointAction = keyof typeof pointActions;

export function calculatePoints({
	action,
	streak,
}: {
	action: PointAction;
	streak: number;
}) {
	const multiplier = Math.min(Math.max(streak, 1), maxStreakMultiplier);
	return pointActions[action].points * multiplier;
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
