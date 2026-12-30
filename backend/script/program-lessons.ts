import { writeFile } from "node:fs/promises";
import { db } from "@/services";

const programId = "";
const outputPath = "script/program-lessons.ignore.json";

if (!programId) {
	console.error("Set `programId` to the program you want to inspect.");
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

const program = await db.query.program.findFirst({
	where: { id: programId },
	columns: {
		id: true,
		name: true,
		lessons: true,
	},
	with: {
		lessonList: {
			columns: {
				id: true,
				name: true,
				report: true,
			},
		},
	},
});

if (!program) {
	console.error(`Program not found: ${programId}`);
	process.exit(1);
}

const lessons = orderByIds(program.lessonList, program.lessons ?? []).map(
	(lesson, index) => ({
		index: index + 1,
		id: lesson.id,
		title: lesson.name,
		report: lesson.report ?? null,
	}),
);

const output = {
	id: program.id,
	name: program.name,
	lessonCount: lessons.length,
	lessons,
};

await writeFile(outputPath, `${JSON.stringify(output, null, "\t")}\n`);

console.table(
	lessons.map(({ index, id, title, report }) => ({
		index,
		id,
		title,
		hasReport: Boolean(report),
	})),
);
console.log(`written ${outputPath}`);

process.exit(0);
