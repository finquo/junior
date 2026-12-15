"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../_components/load-query";
import { StudentErrorCard } from "../../_components/state-card";
import { StudentStatsCard } from "../_components/student-stats-card";
import { ActivityHeatmap } from "./_components/activity-heatmap";
import { BadgesCard } from "./_components/badges-card";
import { PointsBreakdown } from "./_components/points-breakdown";
import { QuizBreakdown } from "./_components/quiz-breakdown";
import { WatchTimeChart } from "./_components/watch-time-chart";

type ActivityRow = API_Returns["student"]["getActivity"][number];

function ActivitySection({
	activity,
	hasCourses,
	hasProgram,
}: {
	activity: ActivityRow[];
	hasCourses: boolean;
	hasProgram: boolean;
}) {
	if (!hasCourses) {
		return (
			<ActivityHeatmap
				activity={activity}
				hasCourses={false}
				hasProgram={hasProgram}
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
			<WatchTimeChart activity={activity} />
			<ActivityHeatmap
				activity={activity}
				hasCourses={hasCourses}
				hasProgram={hasProgram}
			/>
		</div>
	);
}

export default function Page() {
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);
	const { data: program } = useQuery(api.student.getProgram.queryOptions());
	const hasCourses = courses.length > 0;
	const hasProgram = Boolean(program);

	return (
		<div className="flex flex-col gap-4">
			<StudentStatsCard />
			<BadgesCard />
			<LoadQuery
				label="Activity"
				skeleton={{ className: "h-80 w-full" }}
				api={api.student.getActivity.queryOptions({ input: { days: 365 } })}
				empty={() => (
					<ActivitySection
						activity={[]}
						hasCourses={hasCourses}
						hasProgram={hasProgram}
					/>
				)}
				error={() => (
					<StudentErrorCard
						title="We couldn't load your activity"
						description="Please try again in a moment."
					/>
				)}
			>
				{(activity) => (
					<ActivitySection
						activity={activity}
						hasCourses={hasCourses}
						hasProgram={hasProgram}
					/>
				)}
			</LoadQuery>
			{hasCourses ? (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
					<QuizBreakdown />
					<PointsBreakdown />
				</div>
			) : (
				<PointsBreakdown />
			)}
		</div>
	);
}
