"use client";

import { useQuery } from "@tanstack/react-query";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../../_components/state-card";
import { CourseStepper } from "../../../../_components/course-stepper";
import { CertificateItemCard } from "../../../courses/_components/certificate-item";
import { RefreshModules } from "../../../courses/_components/module-progress";
import { Timeline } from "../../../courses/_components/timeline";

export default function Page() {
	const id = useParams<{ id: string }>().id;
	const { data: course } = useQuery(
		api.student.getCourseMeta.queryOptions({ input: { courseId: id } }),
	);

	return (
		<>
			<CourseStepper courseId={id} />
			{course?.completed && (
				<CertificateItemCard enrollmentId={course.enrollmentId} />
			)}
			<LoadQuery
				label="Course timeline"
				api={api.student.getCourseVideoGroups.queryOptions({
					input: { courseId: id },
				})}
				empty={() => (
					<StudentStateCard
						title="Modules coming soon"
						description="Your first module is on its way. Check back soon!"
					/>
				)}
				error={() => (
					<StudentErrorCard
						title="We couldn't load this course timeline"
						description="Please try again in a moment."
					/>
				)}
				wrapper={(children) => (
					<Card>
						<CardHeader>
							<CardTitle>Course modules</CardTitle>
							<CardDescription>
								Finish a module to open the next one.
							</CardDescription>
							<CardAction>
								<RefreshModules courseId={id} />
							</CardAction>
						</CardHeader>
						<CardContent>{children}</CardContent>
					</Card>
				)}
			>
				{(modules) => <Timeline courseId={id} modules={modules} />}
			</LoadQuery>
		</>
	);
}
