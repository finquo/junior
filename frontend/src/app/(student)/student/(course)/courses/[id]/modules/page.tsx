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
import { Timeline } from "../../../_components/timeline";
import { CertificateItemCard } from "../../../courses/_components/certificate-item";
import { RefreshModules } from "../../../courses/_components/module-progress";

export default function Page() {
	const id = useParams<{ id: string }>().id;
	const { data: course } = useQuery(
		api.student.getCourseMeta.queryOptions({ input: { courseId: id } }),
	);

	return (
		<div className="space-y-4">
			{course?.completed && (
				<CertificateItemCard enrollmentId={course.enrollmentId} />
			)}
			<LoadQuery
				label="Course timeline"
				skeleton={{ className: "h-20 w-full", count: 4 }}
				errorWrapper={(c) => <div className="flex flex-col gap-4">{c}</div>}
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
				{(modules) => (
					<Timeline
						courseId={id}
						modules={modules}
						quiz={course?.quiz}
						completed={course?.completed}
						enrollmentId={course?.enrollmentId}
					/>
				)}
			</LoadQuery>
		</div>
	);
}
