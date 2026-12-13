"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { PopActionBar } from "../../_components/pop/pop-action-bar";
import { PopModuleHeader } from "../../_components/pop/pop-module-header";
import { PopStepList } from "../../_components/pop/pop-step-list";
import { ModuleLockedItem } from "../../courses/_components/module-lock";

function NotFound() {
	return (
		<StudentStateCard
			title="Module not found"
			description="This module is not available in this course."
		/>
	);
}

/** Pop theme module screen: header, steps (videos then quiz), one big button. */
export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Module"
			api={api.student.getModulePage.queryOptions({
				input: { moduleId: id },
			})}
			empty={() => <NotFound />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load this module"
					description="Please try again in a moment."
				/>
			)}
		>
			{(page) => {
				const module = page.modules.find((item) => item.id === id);
				if (!module) return <NotFound />;

				return (
					<div className="flex flex-col gap-4 pb-20 md:pb-0">
						<PopModuleHeader module={module} courseId={page.courseId} />
						{module.locked && <ModuleLockedItem module={module} />}
						<PopStepList module={module} />
						<PopActionBar
							module={module}
							modules={page.modules}
							courseId={page.courseId}
						/>
					</div>
				);
			}}
		</LoadQuery>
	);
}
