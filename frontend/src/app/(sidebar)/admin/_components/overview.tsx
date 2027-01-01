"use client";

import { useQuery } from "@tanstack/react-query";
import {
	AlertTriangleIcon,
	ArrowUpRightIcon,
	CalendarX2Icon,
	CreditCardIcon,
	HourglassIcon,
	MessageSquareWarningIcon,
	RefreshCwIcon,
	UserRoundXIcon,
	WalletIcon,
} from "lucide-react";
import Link from "next/link";
import { formatMoney } from "utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/hooks/api";

function Stat({
	label,
	value,
	hint,
	isPending,
}: {
	label: string;
	value: string | number | undefined;
	hint?: string;
	isPending: boolean;
}) {
	return (
		<Card size="sm">
			<CardHeader>
				<CardDescription>{label}</CardDescription>
				<CardTitle className="text-2xl">
					{isPending ? <Skeleton className="h-8 w-16" /> : value}
				</CardTitle>
				{hint && <CardDescription>{hint}</CardDescription>}
			</CardHeader>
		</Card>
	);
}

export function DashboardKpis({
	days,
	role,
}: {
	days: number;
	role: "admin" | "scheduler" | "teacher" | "financier";
}) {
	const { data, isPending } = useQuery(
		api.dashboard.kpis.queryOptions({ input: { days } }),
	);

	const attendanceRate =
		data && data.sessions && data.sessions.total > 0
			? Math.round((data.sessions.attended / data.sessions.total) * 100)
			: 0;
	const revenue =
		(data?.revenue ?? [])
			.map((row) => formatMoney(row.amount, row.currency))
			.join(" · ") || "0";

	return (
		<div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
			<Stat
				label="Students"
				value={data?.students?.total}
				hint={`${data?.students?.inProgram ?? 0} in a program`}
				isPending={isPending}
			/>
			<Stat
				label={`New in ${days} days`}
				value={data?.students?.joined}
				hint="students"
				isPending={isPending}
			/>
			<Stat
				label={`Active in ${days} days`}
				value={data?.students?.active}
				hint="students"
				isPending={isPending}
			/>
			<Stat
				label={`Sessions in ${days} days`}
				value={data?.sessions?.total}
				hint={`${attendanceRate}% attended`}
				isPending={isPending}
			/>
			{role !== "teacher" && (
				<Stat
					label={`Revenue in ${days} days`}
					value={revenue}
					isPending={isPending}
				/>
			)}
			{role === "admin" && (
				<Stat
					label="Open feedback"
					value={data?.pendingFeedback ?? 0}
					isPending={isPending}
				/>
			)}
		</div>
	);
}

export function DashboardAttention({
	role,
}: {
	role: "admin" | "scheduler" | "teacher" | "financier";
}) {
	const { data, isPending } = useQuery(api.dashboard.attention.queryOptions());

	const items = [
		{
			icon: <WalletIcon />,
			show: role !== "teacher",
			label: "Students with remaining balance",
			count: data?.studentsWithBalance,
			href: "/payments",
		},
		{
			icon: <UserRoundXIcon />,
			label: "Students idle for 14+ days",
			count: data?.idleStudents,
			href: "/students",
		},
		{
			icon: <CalendarX2Icon />,
			label: "Sessions past their end time, never started",
			count: data?.missedSessions,
			href: "/slots",
		},
		{
			icon: <RefreshCwIcon />,
			label: "Reschedule requests",
			count: data?.rescheduleRequests,
			href: "/slots",
		},
		{
			icon: <HourglassIcon />,
			show: role !== "teacher",
			label: "Course access expiring in 14 days",
			count: data?.expiringEnrollments,
			href: "/courses/users",
		},
		{
			icon: <CreditCardIcon />,
			show: role === "admin" || role === "financier",
			label: "Failed orders in the last 30 days",
			count: data?.failedOrders,
			href: "/courses/payments",
		},
		{
			icon: <MessageSquareWarningIcon />,
			show: role === "admin",
			label: "Unresolved feedback",
			count: data?.pendingFeedback,
			href: "/feedbacks",
		},
	].filter((item) => item.show !== false);

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<AlertTriangleIcon /> Needs attention
				</CardTitle>
				<CardDescription>Things that usually need a follow-up</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					{items.map((item) => (
						<Item key={item.label} variant="outline" size="sm">
							<ItemMedia variant="icon">{item.icon}</ItemMedia>
							<ItemContent>
								<ItemTitle>{item.label}</ItemTitle>
								<ItemDescription>
									{isPending && <Skeleton className="h-4 w-10" />}
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								{!isPending && (
									<Badge variant={item.count ? "warning" : "secondary"}>
										{item.count ?? 0}
									</Badge>
								)}
								<Button asChild variant="ghost" size="sm">
									<Link href={item.href as "/"}>
										View
										<ArrowUpRightIcon />
									</Link>
								</Button>
							</ItemActions>
						</Item>
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
