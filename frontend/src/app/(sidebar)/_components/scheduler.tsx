"use client";

import {
	BookOpenCheckIcon,
	BriefcaseBusinessIcon,
	CalendarHeartIcon,
	ClipboardCheckIcon,
	ComponentIcon,
	FolderOpenIcon,
	GraduationCapIcon,
	LandPlotIcon,
	MessageSquareWarningIcon,
	PackageIcon,
	PlusIcon,
	UserPenIcon,
	UsersIcon,
	VideoIcon,
} from "lucide-react";
import type * as React from "react";
import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarRail,
} from "@/components/ui/sidebar";
import { api } from "@/hooks/api";

export function SidebarConfig({
	...props
}: React.ComponentProps<typeof Sidebar>) {
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<TeamSwitcher href="/scheduler" />
			</SidebarHeader>
			<SidebarContent>
				<NavMain
					title="Users"
					items={[
						{
							title: "Teachers",
							url: "/teachers",
							icon: <BriefcaseBusinessIcon />,
							fetchItems: {
								api: api.sidebar.teachers.queryOptions(),
								getLink: (id) => `/teachers/${id}`,
							},
						},
						{
							title: "Students",
							url: "/students",
							icon: <GraduationCapIcon />,
							fetchItems: {
								api: api.sidebar.students.queryOptions(),
								getLink: (id) => `/students/${id}`,
							},
						},
					]}
				/>
				<NavMain
					title="Platform"
					items={[
						{
							title: "Programs",
							url: "/programs",
							icon: <ComponentIcon />,
							subItems: [
								{
									icon: <UsersIcon />,
									title: "Students",
									url: "/programs/users",
								},
								{
									icon: <BookOpenCheckIcon />,
									title: "Lessons",
									url: "/lessons",
								},
								{
									icon: <ClipboardCheckIcon />,
									title: "Answers",
									url: "/programs/anwsers",
								},
							],
							fetchItems: {
								api: api.sidebar.programs.queryOptions(),
								getLink: (id) => `/programs/${id}`,
							},
						},
						{
							title: "Courses",
							url: "/courses",
							icon: <LandPlotIcon />,
							fetchItems: {
								api: api.sidebar.courses.queryOptions(),
								getLink: (id) => `/courses/${id}`,
							},
							subItems: [
								{
									icon: <UsersIcon />,
									title: "Students",
									url: "/courses/users",
								},
								{
									icon: <BookOpenCheckIcon />,
									title: "Modules",
									url: "/modules",
								},
								{
									icon: <ClipboardCheckIcon />,
									title: "Answers",
									url: "/courses/anwsers",
								},
								{
									icon: <VideoIcon />,
									title: "Videos",
									url: "/videos",
								},
								{
									icon: <FolderOpenIcon />,
									title: "Media",
									url: "/courses/medias",
								},
							],
						},
						{
							title: "Materials",
							url: "/materials",
							icon: <PackageIcon />,
							subItems: [
								{
									icon: <PlusIcon />,
									title: "Create New",
									url: "/materials/new",
								},
							],
						},
						{
							title: "Slots",
							url: "/slots",
							icon: <VideoIcon />,
							subItems: [
								{
									icon: <PlusIcon />,
									title: "Create New Slot",
									url: "/slots/new",
								},
								{
									icon: <MessageSquareWarningIcon />,
									title: "Feedback",
									url: "/feedbacks",
								},
							],
							fetchItems: {
								api: api.sidebar.slots.queryOptions(),
								getLink: (id) => `/slots/${id}`,
							},
						},
					]}
				/>
				<NavProjects
					title="Profile"
					link={[
						{
							name: "Calender",
							url: "/calender",
							icon: <CalendarHeartIcon />,
						},
						{
							name: "Edit",
							url: "/scheduler/edit",
							icon: <UserPenIcon />,
						},
					]}
				/>
			</SidebarContent>
			<SidebarFooter>
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
