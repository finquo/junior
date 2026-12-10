import type { LessonFileKind } from "./config";

export const LESSON_ROOT_PREFIX = "lesson/";

export const lessonFileKey = (lessonId: string, kind: LessonFileKind) =>
	`${LESSON_ROOT_PREFIX}${lessonId}/${kind}` as const;
