import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Quiz } from "@/config";
import { schema } from "@/db";
import { db } from "@/services";

const programId = "";
const newProgramName = "Financial Literacy - Level";

if (!programId) {
	console.error("Set `programId` to the program you want to clone.");
	process.exit(1);
}

function orderByIds<T extends { id: string }>(items: T[], order: string[]) {
	const position = new Map(order.map((id, index) => [id, index]));
	return [...items].sort(
		(a, b) =>
			(position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
			(position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
	);
}

function cloneQuizList(quiz: Quiz[] | null) {
	if (!quiz) return null;
	return quiz.map((question) => ({
		...question,
		id: randomUUID(),
	}));
}

const source = await db.query.program.findFirst({
	where: { id: programId },
	with: {
		lessonList: true,
	},
});

if (!source) {
	console.error(`Program not found: ${programId}`);
	process.exit(1);
}

const result = await db.transaction(async (tx) => {
	const newProgramId = randomUUID();

	await tx.insert(schema.program).values({
		id: newProgramId,
		name: newProgramName || `${source.name} (Copy)`,
		description: source.description,
		price: source.price,
		lessons: [],
		materials: [],
	});

	const orderedLessons = orderByIds(source.lessonList, source.lessons ?? []);
	const lessonIdMap = new Map<string, string>();
	const newLessonIds: string[] = [];
	let totalQuizzes = 0;

	for (const lesson of orderedLessons) {
		const clonedQuiz = cloneQuizList(lesson.quiz);
		totalQuizzes += clonedQuiz?.length ?? 0;

		const [createdLesson] = await tx
			.insert(schema.lesson)
			.values({
				name: lesson.name,
				description: lesson.description,
				language: lesson.language,
				program: newProgramId,
				quiz: clonedQuiz,
				report: lesson.report,
				period: lesson.period,
			})
			.returning({ id: schema.lesson.id });

		if (!createdLesson) {
			throw new Error(`Failed to insert cloned lesson for ${lesson.id}`);
		}

		lessonIdMap.set(lesson.id, createdLesson.id);
		newLessonIds.push(createdLesson.id);
	}

	const materials = source.materials.map((material) => ({
		id: randomUUID(),
		name: material.name,
		lessons: material.lessons.flatMap((id) => {
			const mapped = lessonIdMap.get(id);
			return mapped ? [mapped] : [];
		}),
	}));

	await tx
		.update(schema.program)
		.set({
			lessons: newLessonIds,
			materials,
		})
		.where(eq(schema.program.id, newProgramId));

	return {
		programId: newProgramId,
		lessons: newLessonIds.length,
		quizzes: totalQuizzes,
	};
});

console.log(
	`cloned program=${result.programId} lessons=${result.lessons} quizzes=${result.quizzes}`,
);

process.exit(0);
