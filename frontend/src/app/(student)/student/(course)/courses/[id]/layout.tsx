"use client";

import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { CourseStepper } from "../../../_components/course-stepper";
import { CourseContextHeader } from "../../_components/route-header";

export default function Layout({ children }: { children: React.ReactNode }) {
	const id = useParams<{ id: string }>().id;
	const segment = useSelectedLayoutSegment();

	return (
		<>
			{segment === null && (
				<CourseContextHeader target={{ courseId: id }} variant="course" />
			)}
			{segment === "modules" && (
				<CourseContextHeader target={{ courseId: id }} variant="modules" />
			)}
			<CourseStepper input={{ courseId: id }} />
			{children}
		</>
	);
}
