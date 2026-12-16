import { formatHoursMinutes } from "utils";
import { db } from "@/services";

const courses = await db.query.course.findMany({
	columns: {
		id: true,
		name: true,
	},
	with: {
		videos: {
			columns: {
				id: true,
				duration: true,
			},
		},
	},
	orderBy: { name: "asc" },
});

let grandTotalSeconds = 0;
let grandTotalVideos = 0;
let grandMissingDuration = 0;

const rows = courses.map((course) => {
	const totalSeconds = course.videos.reduce(
		(sum, video) => sum + (video.duration ?? 0),
		0,
	);
	const missingDuration = course.videos.filter(
		(video) => video.duration === null,
	).length;

	grandTotalSeconds += totalSeconds;
	grandTotalVideos += course.videos.length;
	grandMissingDuration += missingDuration;

	return {
		id: course.id,
		course: course.name,
		videos: course.videos.length,
		missingDuration,
		watchableTime: formatHoursMinutes(Math.round(totalSeconds / 60)),
		seconds: totalSeconds,
	};
});

console.table(rows);
console.log(
	`Total: courses=${courses.length} videos=${grandTotalVideos} missingDuration=${grandMissingDuration} watchableTime="${formatHoursMinutes(Math.round(grandTotalSeconds / 60))}" (${grandTotalSeconds}s)`,
);

process.exit(0);
