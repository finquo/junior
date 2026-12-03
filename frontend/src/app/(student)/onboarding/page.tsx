"use client";

import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { Container } from "../_components/container";
import { LoadQuery } from "../_components/load-query";
import { Loader } from "../_components/loader";
import { StudentErrorCard } from "../_components/state-card";
import { Onboarding } from "./_components/onboarding";

/** First-run setup. Lives outside `student/` so it has no header or nav. */
export default function Page() {
	// Wait for the session: the step forms read the name and picture from it
	// once, when they mount. This page is outside the `student/` gate.
	const { isPending } = useAuth();
	if (isPending) return <Loader />;

	return (
		<Container center className="gap-8">
			<img
				src="/logo-with-text.png"
				alt="Finquo Junior"
				className="h-14 w-auto"
			/>
			<LoadQuery
				label="Your Account"
				api={api.student.get.queryOptions()}
				error={() => (
					<StudentErrorCard
						title="We couldn't load your account"
						description="Please log in and try again."
					/>
				)}
			>
				{(student) => <Onboarding student={student} />}
			</LoadQuery>
		</Container>
	);
}
