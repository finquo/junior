"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import Loader from "@/components/loader";
import { useCallAuth } from "@/hooks/call";
import { LessonFileViewer } from "../../_components/lesson-file-viewer";

export default function Layout({ children }: { children: React.ReactNode }) {
	const id = useParams<{ id: string }>().id;
	const router = useRouter();
	const { data: user, isPending } = useCallAuth();

	useEffect(() => {
		if (!isPending && !user) {
			router.replace(`/call/${id}` as "/");
		}
	}, [isPending, user, router, id]);

	if (isPending || !user) return <Loader />;

	return (
		<div className="flex h-full min-h-0 flex-col md:flex-row">
			<div className="grid min-h-0 min-w-0 flex-1 grid-rows-[1fr]">
				{children}
			</div>
			<LessonFileViewer />
		</div>
	);
}
