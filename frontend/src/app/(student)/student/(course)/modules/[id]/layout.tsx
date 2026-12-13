"use client";

import { useParams } from "next/navigation";
import { CourseContextHeader } from "../../_components/route-header";

export default function Layout({ children }: { children: React.ReactNode }) {
	const moduleId = useParams<{ id: string }>().id;

	return (
		<>
			<CourseContextHeader target={{ moduleId }} />
			{children}
		</>
	);
}
