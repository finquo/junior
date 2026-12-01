"use client";

import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { StudentErrorCard } from "../../_components/state-card";
import { AboutForm } from "./_components/about-form";
import { HomeForm } from "./_components/home-form";
import { SchoolForm } from "./_components/school-form";
import { StayForm } from "./_components/stay-form";

export default function Page() {
	return (
		<LoadQuery
			label="Student Profile"
			api={api.student.get.queryOptions()}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your profile"
					description="Please try again in a moment."
				/>
			)}
		>
			{(student) => (
				<div className="grid gap-4 lg:w-5xl lg:grid-cols-2 lg:items-start xl:w-7xl">
					<div className="flex flex-col gap-4">
						<AboutForm />
						<SchoolForm student={student} />
					</div>
					<div className="flex flex-col gap-4">
						<HomeForm student={student} />
						<StayForm student={student} />
					</div>
				</div>
			)}
		</LoadQuery>
	);
}
