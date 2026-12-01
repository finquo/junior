"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { StudentProfile } from "../_components/profile";

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Student"
			api={api.core.student.get.queryOptions({ input: { id } })}
		>
			{(data) => <StudentProfile data={data} />}
		</LoadQuery>
	);
}
