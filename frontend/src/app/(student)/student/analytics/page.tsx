"use client";

import { useAuth } from "@/hooks/auth";
import { Loader } from "../../_components/loader";

export default function Page() {
	const { user } = useAuth();

	if (!user) {
		return <Loader />;
	}

	return (
		<iframe
			title="PDF"
			src={`/analytics/students/${user.id}`}
			className="h-full w-full"
		/>
	);
}
