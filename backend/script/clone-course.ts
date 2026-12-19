import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Quiz } from "@/config";
import { schema } from "@/db";
import { db } from "@/services";

const courseId = "";

if (!courseId) {
	console.error("Set `courseId` to the course you want to clone.");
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
	const idMap = new Map<string, string>();
	if (!quiz) return { cloned: null, idMap };

	const cloned = quiz.map((question) => {
		const id = randomUUID();
		idMap.set(question.id, id);
		return { ...question, id };
	});

	return { cloned, idMap };
}

const source = await db.query.course.findFirst({
	where: { id: courseId },
	with: {
		moduleList: {
			with: {
				videoList: true,
			},
		},
	},
});

if (!source) {
	console.error(`Course not found: ${courseId}`);
	process.exit(1);
}

const result = await db.transaction(async (tx) => {
	const { cloned: courseQuiz } = cloneQuizList(source.quiz);

	const [createdCourse] = await tx
		.insert(schema.course)
		.values({
			name: source.name,
			description: source.description,
			language: source.language,
			price: source.price,
			anchorPrice: source.anchorPrice,
			quiz: courseQuiz,
			modules: [],
		})
		.returning({ id: schema.course.id });

	if (!createdCourse) {
		throw new Error("Failed to insert cloned course");
	}

	const orderedModules = orderByIds(source.moduleList, source.modules ?? []);
	const newModuleIds: string[] = [];
	let totalVideos = 0;

	for (const mod of orderedModules) {
		const { cloned: modQuiz, idMap: quizIdMap } = cloneQuizList(mod.quiz);

		const [createdModule] = await tx
			.insert(schema.module)
			.values({
				course: createdCourse.id,
				name: mod.name,
				description: mod.description,
				quiz: modQuiz,
				minGapMinutes: mod.minGapMinutes,
				videos: [],
			})
			.returning({ id: schema.module.id });

		if (!createdModule) {
			throw new Error(`Failed to insert cloned module for ${mod.id}`);
		}

		const orderedVideos = orderByIds(mod.videoList, mod.videos ?? []);
		const newVideoIds: string[] = [];

		for (const video of orderedVideos) {
			const quizId = video.quizId
				? (quizIdMap.get(video.quizId) ?? null)
				: null;

			const [createdVideo] = await tx
				.insert(schema.video)
				.values({
					course: createdCourse.id,
					module: createdModule.id,
					name: video.name,
					description: video.description,
					tryAt: video.tryAt,
					quizId,
					duration: null,
				})
				.returning({ id: schema.video.id });

			if (!createdVideo) {
				throw new Error(`Failed to insert cloned video for ${video.id}`);
			}

			newVideoIds.push(createdVideo.id);
			totalVideos++;
		}

		await tx
			.update(schema.module)
			.set({ videos: newVideoIds })
			.where(eq(schema.module.id, createdModule.id));

		newModuleIds.push(createdModule.id);
	}

	await tx
		.update(schema.course)
		.set({ modules: newModuleIds })
		.where(eq(schema.course.id, createdCourse.id));

	return {
		courseId: createdCourse.id,
		modules: newModuleIds.length,
		videos: totalVideos,
	};
});

console.log(
	`cloned course=${result.courseId} modules=${result.modules} videos=${result.videos}`,
);

process.exit(0);
