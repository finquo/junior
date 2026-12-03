"use client";

import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../_components/load-query";
import { NextClass } from "../../_components/next-class";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";
import { Journey } from "./_components/journey";
import { MentorCard } from "./_components/mentor";

type ProgramData = NonNullable<API_Returns["student"]["getProgram"]>;
type LessonRecord = API_Returns["student"]["getLessons"][number];
type SlotRecord = API_Returns["student"]["getSlots"][number];

function ProgramView({
	program,
	lessons,
	slots,
}: {
	program: ProgramData;
	lessons: LessonRecord[];
	slots: SlotRecord[];
}) {
	const now = Date.now();
	const upcoming = slots
		.filter((slot) => new Date(slot.expectedEndTime).getTime() >= now)
		.sort(
			(a, b) =>
				new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
		);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-4">
				{upcoming[0] && <NextClass slot={upcoming[0]} />}
				<MentorCard />
			</div>
			<Journey program={program} lessons={lessons} upcoming={upcoming} />
		</div>
	);
}

function ProgramSlots({
	program,
	lessons,
}: {
	program: ProgramData;
	lessons: LessonRecord[];
}) {
	return (
		<LoadQuery
			label="Classes"
			api={api.student.getSlots.queryOptions()}
			empty={() => (
				<ProgramView program={program} lessons={lessons} slots={[]} />
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your classes"
					description="Please try again in a moment."
				/>
			)}
		>
			{(slots) => (
				<ProgramView program={program} lessons={lessons} slots={slots} />
			)}
		</LoadQuery>
	);
}

export default function Page() {
	return (
		<LoadQuery
			label="Program"
			api={api.student.getProgram.queryOptions()}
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
			{(program) => (
				<LoadQuery
					label="Lessons"
					api={api.student.getLessons.queryOptions()}
					empty={() => <ProgramSlots program={program} lessons={[]} />}
					error={() => (
						<StudentErrorCard
							title="We couldn't load your lessons"
							description="Please try again in a moment."
						/>
					)}
				>
					{(lessons) => <ProgramSlots program={program} lessons={lessons} />}
				</LoadQuery>
			)}
		</LoadQuery>
	);
}
