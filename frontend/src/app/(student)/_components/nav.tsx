"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "design/ui/avatar";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "design/ui/sidebar";
import {
	BroomSparklesIcon,
	ChartPieIcon,
	GraduationCapIcon,
	HomeIcon,
	LandPlotIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";

const navItems = [
	{
		id: "home",
		label: "Home",
		href: "/student",
		subLinks: [],
		icon: HomeIcon,
	},
	{
		id: "course",
		label: "Course",
		href: "/student/courses",
		subLinks: ["/student/courses/", "/student/videos/", "/student/modules/"],
		icon: LandPlotIcon,
	},
	{
		id: "program",
		label: "Program",
		href: "/student/program",
		subLinks: [],
		icon: GraduationCapIcon,
	},
	{
		id: "progress",
		label: "Spark",
		href: "/student/progress",
		subLinks: [],
		icon: BroomSparklesIcon,
	},
] as const;

function useNavItems() {
	const pathname = usePathname();
	const { data: program } = useQuery(api.student.getProgram.queryOptions());
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);

	const visible: Record<(typeof navItems)[number]["id"], boolean> = {
		home: true,
		course: courses.length > 0,
		progress: courses.length > 0 || Boolean(program),
		program: Boolean(program),
	};

	return navItems
		.filter((item) => visible[item.id])
		.map((item) => ({
			...item,
			active: pathname === item.href,
			subPath: item.subLinks.some((s) => pathname.startsWith(s)),
		}));
}

function Profile({ showName }: { showName?: boolean }) {
	const { data: user } = useAuth();

	if (!user) return null;

	const fallback = user.name.trim().charAt(0).toUpperCase() || "U";

	return (
		<>
			<Avatar size="sm">
				<AvatarImage src={user.image ?? undefined} alt={user.name} />
				<AvatarFallback>{fallback}</AvatarFallback>
			</Avatar>
			{showName && <span className="truncate font-heading">{user.name}</span>}
		</>
	);
}

export function StudentSidebar() {
	const pathname = usePathname();
	const items = useNavItems();

	return (
		<Sidebar collapsible="none" className="hidden h-svh shrink-0 md:flex">
			<SidebarHeader>
				<Link
					href="/student"
					aria-label="Finquo Junior home"
					className="flex h-12 items-center px-2"
				>
					<Logo className="h-9 group-data-[collapsible=icon]:hidden" />
					<img
						src="/favicon.png"
						alt="Finquo Junior"
						className="hidden size-6 group-data-[collapsible=icon]:block"
					/>
				</Link>
			</SidebarHeader>
			<SidebarContent className="overflow-hidden">
				<SidebarGroup>
					<SidebarGroupContent>
						<SidebarMenu className="gap-2">
							{items.map((item) => (
								<SidebarMenuItem key={item.id}>
									<SidebarMenuButton
										size="lg"
										isActive={item.active || item.subPath}
										tooltip={item.label}
										render={<Link href={item.href} />}
									>
										<item.icon />
										<span>{item.label}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="lg"
							isActive={pathname === "/student/profile"}
							tooltip="Profile"
							render={<Link href="/student/profile" />}
						>
							<Profile showName />
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}

export function StudentHeader() {
	return (
		<header className="sticky top-0 z-40 flex h-16 items-center justify-between border-border border-b-2 bg-secondary-background px-4 md:hidden">
			<Link
				href="/student/profile"
				aria-label="Profile"
				className="flex min-w-0 items-center gap-2"
			>
				<Profile showName />
			</Link>
			<Link href="/student" aria-label="Finquo Junior home">
				<Logo className="h-8" />
			</Link>
		</header>
	);
}

export function StudentBottomNav() {
	const items = useNavItems();

	return (
		<nav
			aria-label="Student navigation"
			className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-border border-t-2 bg-secondary-background p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
		>
			{items.map((item) => {
				const isActive = item.active || item.subPath;
				return (
					<Link
						key={item.id}
						href={item.href}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"flex flex-1 flex-col items-center gap-1 rounded-base border-2 border-transparent py-2 font-base text-xs transition-all [&_svg]:size-5",
							isActive &&
								"border-border bg-main text-main-foreground shadow-shadow",
						)}
					>
						<item.icon />
						{item.label}
					</Link>
				);
			})}
		</nav>
	);
}
