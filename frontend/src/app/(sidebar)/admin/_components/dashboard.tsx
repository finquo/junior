"use client";

import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardCourses } from "./courses";
import { DashboardAttention, DashboardKpis } from "./overview";
import { DashboardRevenue } from "./revenue";
import { DashboardSessions } from "./sessions";
import { DashboardStudents } from "./students";
import { UsersPerCourse, UsersPerProgram } from "./usage";

const descriptions = {
	admin: "Everything happening on the platform at a glance",
	financier: "Students, sessions and payments across the platform",
	scheduler: "The students and sessions you supervise",
	teacher: "The students you mentor and your sessions",
} as const;

const rangeOptions = [
	{ label: "7 days", value: 7 },
	{ label: "30 days", value: 30 },
	{ label: "90 days", value: 90 },
];

export function Dashboard({
	role,
}: {
	role: "admin" | "scheduler" | "teacher" | "financier";
}) {
	const [days, setDays] = useQueryState("days", parseAsInteger.withDefault(30));
	const [tab, setTab] = useQueryState(
		"tab",
		parseAsString.withDefault("overview"),
	);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Dashboard</FrameTitle>
				<FrameDescription>{descriptions[role]}</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{rangeOptions.map((option) => (
							<Button
								key={option.value}
								size="sm"
								variant={days === option.value ? "default" : "outline"}
								onClick={() => setDays(option.value)}
							>
								{option.label}
							</Button>
						))}
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>

			<FramePanel>
				<DashboardKpis days={days} role={role} />
				<Tabs value={tab} onValueChange={setTab}>
					<TabsList>
						<TabsTrigger value="overview">Overview</TabsTrigger>
						<TabsTrigger value="students">Students</TabsTrigger>
						<TabsTrigger value="sessions">Sessions</TabsTrigger>
						<TabsTrigger value="courses">Courses</TabsTrigger>
						{role !== "teacher" && (
							<TabsTrigger value="revenue">Revenue</TabsTrigger>
						)}
					</TabsList>
					<TabsContent value="overview" className="flex flex-col gap-4">
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
							<UsersPerCourse />
							<UsersPerProgram />
						</div>
						<DashboardAttention role={role} />
					</TabsContent>
					<TabsContent value="students">
						<DashboardStudents days={days} />
					</TabsContent>
					<TabsContent value="sessions">
						<DashboardSessions days={days} role={role} />
					</TabsContent>
					<TabsContent value="courses">
						<DashboardCourses days={days} />
					</TabsContent>
					{role !== "teacher" && (
						<TabsContent value="revenue">
							<DashboardRevenue days={days} />
						</TabsContent>
					)}
				</Tabs>
			</FramePanel>
		</Frame>
	);
}
