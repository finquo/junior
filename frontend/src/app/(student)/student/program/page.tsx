"use client";

import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";
import { Journey } from "./_components/journey";
import { MaterialsCard } from "./_components/materials-card";
import { ProgramSchedule } from "./_components/program-schedule";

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
	return (
		<div className="space-y-4">
			<Journey program={program} lessons={lessons} slots={slots} />
			<ProgramSchedule slots={slots} />
			<MaterialsCard program={program} />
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
			skeleton={{ className: "h-56 w-full", count: 3 }}
			errorWrapper={(c) => <div className="flex flex-col gap-4">{c}</div>}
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
					skeleton={{ className: "h-56 w-full", count: 3 }}
					errorWrapper={(c) => <div className="flex flex-col gap-4">{c}</div>}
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
