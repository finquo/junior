"use client";

import { api } from "@/hooks/api";
import { LoadQuery } from "../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";
import { Journey } from "./_components/journey";
import { MaterialsCard } from "./_components/materials-card";
import { UpcomingLessonCard } from "./_components/upcoming-lesson-card";

export default function Page() {
	return (
		<LoadQuery
			label="Program"
			api={api.student.getProgramSchedule.queryOptions()}
			empty={() => (
				<StudentStateCard
					title="No program yet"
					description="Your program will show up here as soon as it's ready for you."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your program"
					description="Please try again in a moment."
				/>
			)}
		>
			{(data) => (
				<div className="space-y-4">
					<Journey program={data.program} rows={data.rows} />
					<UpcomingLessonCard rows={data.rows} />
					<MaterialsCard program={data.program} />
				</div>
			)}
		</LoadQuery>
	);
}
