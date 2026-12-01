"use client";

import { useQuery } from "@tanstack/react-query";
import {
	BookOpenIcon,
	GraduationCapIcon,
	HomeIcon,
	LandPlotIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { ExpandingButtonGroup } from "@/components/animate/expanding-button-group";
import { api } from "@/hooks/api";
import { StudentNavUser } from "./nav-user";

const navItems = [
	{
		id: "Home",
		label: "Home",
		href: "/student",
		icon: <HomeIcon />,
	},
	{
		id: "course",
		label: "Course",
		href: "/student/courses" as "/",
		icon: <LandPlotIcon />,
	},
	{
		id: "program",
		label: "Program",
		href: "/student/program",
		icon: <GraduationCapIcon />,
	},
	// {
	// 	id: "lessons",
	// 	label: "Lessons",
	// 	href: "/student/lessons",
	// 	icon: <BookOpenIcon />,
	// },
] as const;

export function StudentDock() {
	const pathname = usePathname();
	const { data: program } = useQuery(api.student.getProgram.queryOptions());
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);

	const visible: Record<(typeof navItems)[number]["id"], boolean> = {
		Home: true,
		course: courses.length > 0,
		program: Boolean(program),
	};

	return (
		<nav
			aria-label="Student navigation"
			className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"
		>
			<div className="flex items-center justify-center gap-2">
				<ExpandingButtonGroup
					groupLabel="Student sections"
					items={navItems
						.filter((item) => visible[item.id])
						.map((item) => ({
							...item,
							active: pathname === item.href,
						}))}
				/>
				<StudentNavUser />
			</div>
		</nav>
	);
}
