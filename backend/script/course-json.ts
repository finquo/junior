import { writeFile } from "node:fs/promises";
import { formatSeconds } from "utils";
import { db } from "@/services";

const courseId = "";
const outputPath = "script/course.ignore.json";

function orderByIds<T extends { id: string }>(items: T[], order: string[]) {
	const position = new Map(order.map((id, index) => [id, index]));
	return [...items].sort(
		(a, b) =>
			(position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
			(position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
	);
}

const course = await db.query.course.findFirst({
	where: { id: courseId },
	columns: {
		id: true,
		name: true,
		modules: true,
	},
	with: {
		moduleList: {
			columns: {
				id: true,
				name: true,
				videos: true,
			},
			with: {
				videoList: {
					columns: {
						id: true,
						name: true,
						duration: true,
					},
				},
			},
		},
	},
});

if (!course) {
	console.error(`Course not found: ${courseId}`);
	process.exit(1);
}

let totalCourseSeconds = 0;

const modules = orderByIds(course.moduleList, course.modules ?? []).map(
	(mod, index) => {
		let totalModuleSeconds = 0;
		const videos = orderByIds(mod.videoList, mod.videos ?? []).map(
			(video, videoIndex) => {
				const duration = video.duration ?? 0;
				totalModuleSeconds += duration;
				return {
					index: `${index + 1}.${videoIndex + 1}`,
					id: video.id,
					name: video.name,
					length: formatSeconds(duration),
				};
			},
		);

		totalCourseSeconds += totalModuleSeconds;

		return {
			index: `Module ${index + 1}`,
			id: mod.id,
			name: mod.name,
			length: formatSeconds(totalModuleSeconds),
			videoCount: videos.length,
			videos,
		};
	},
);

const output = {
	id: course.id,
	name: course.name,
	length: formatSeconds(totalCourseSeconds),
	moduleCount: modules.length,
	modules,
};

await writeFile(outputPath, `${JSON.stringify(output, null, "\t")}\n`);
console.log(`written ${outputPath}`);

process.exit(0);
