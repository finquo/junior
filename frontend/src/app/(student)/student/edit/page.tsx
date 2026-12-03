"use client";

import { api } from "@/hooks/api";
import { LoadQuery } from "../../_components/load-query";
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
				<div className="flex flex-col gap-4">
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
