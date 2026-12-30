"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon, LoaderIcon } from "lucide-react";
import Link from "next/link";
import { create } from "zustand";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarSeparator,
} from "@/components/ui/sidebar";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { api } from "@/hooks/api";

export type NavMainType = {
	title: string;
	items: {
		title: string;
		/** Omit to make the item only expand its sub items. */
		url?: string;
		icon?: React.ReactNode;
		tooltip?: string;
		isActive?: boolean;
		fetchItems?: FetchItemsType;
		subItems?: {
			icon?: React.ReactNode;
			title: string;
			url: string;
			tooltip?: string;
		}[];
	}[];
};

type SidebarAccordionState = {
	/** URL of the only expanded item; null = nothing expanded by the user yet */
	openItem: string | null;
	setOpenItem: (openItem: string | null) => void;
};

const useSidebarAccordion = create<SidebarAccordionState>((set) => ({
	openItem: null,
	setOpenItem: (openItem) => set({ openItem }),
}));

export function NavMain({ title, items }: NavMainType) {
	const sidebarAccordion = useSidebarAccordion();

	return (
		<SidebarGroup>
			<SidebarGroupLabel>{title}</SidebarGroupLabel>
			<SidebarMenu>
				{items.map((item) => {
					const expandable =
						Boolean(item.subItems?.length) || Boolean(item.fetchItems);

					const label = (
						<>
							{item.icon}
							<span>{item.title}</span>
						</>
					);

					const openKey = item.url ?? item.title;

					const button = item.url ? (
						<SidebarMenuButton
							asChild
							tooltip={item.tooltip ?? item.title}
							isActive={Boolean(item.isActive)}
						>
							<Link href={item.url as "/"}>{label}</Link>
						</SidebarMenuButton>
					) : (
						<CollapsibleTrigger asChild>
							<SidebarMenuButton
								tooltip={item.tooltip ?? item.title}
								isActive={Boolean(item.isActive)}
							>
								{label}
							</SidebarMenuButton>
						</CollapsibleTrigger>
					);

					const isOpen =
						sidebarAccordion.openItem === null
							? Boolean(item.isActive)
							: sidebarAccordion.openItem === openKey;

					return (
						<Collapsible
							key={item.title}
							open={expandable ? isOpen : undefined}
							onOpenChange={
								expandable
									? (open) => sidebarAccordion.setOpenItem(open ? openKey : "")
									: undefined
							}
							className="group/collapsible"
							asChild
						>
							<SidebarMenuItem>
								{button}
								{expandable && (
									<CollapsibleTrigger asChild>
										<SidebarMenuAction className="top-0! right-0! size-8! justify-center rounded-xl transition-transform duration-200 group-data-open/collapsible:rotate-90">
											<ChevronRightIcon />
										</SidebarMenuAction>
									</CollapsibleTrigger>
								)}
								<CollapsibleContent>
									<SidebarMenuSub>
										{item.subItems?.map((subItem) => (
											<SubItemLink
												key={subItem.url}
												title={subItem.title}
												url={subItem.url}
												icon={subItem.icon}
												tooltip={subItem.tooltip}
											/>
										))}
										{item.subItems?.length && item.fetchItems && (
											<SidebarSeparator />
										)}
										{item.fetchItems && (
											<FetchSideBarItems {...item.fetchItems} />
										)}
									</SidebarMenuSub>
								</CollapsibleContent>
							</SidebarMenuItem>
						</Collapsible>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}

function SubItemLink({
	title,
	url,
	icon,
	tooltip,
}: {
	title: string;
	url: string;
	icon?: React.ReactNode;
	tooltip?: string;
}) {
	const button = (
		<SidebarMenuSubButton asChild>
			<Link href={url as "/"}>
				{icon}
				<span>{title}</span>
			</Link>
		</SidebarMenuSubButton>
	);

	return (
		<SidebarMenuSubItem>
			{tooltip ? (
				<Tooltip>
					<TooltipTrigger asChild>{button}</TooltipTrigger>
					<TooltipContent side="right">{tooltip}</TooltipContent>
				</Tooltip>
			) : (
				button
			)}
		</SidebarMenuSubItem>
	);
}

type SidebarItem = {
	id: string;
	title: string;
	tooltip?: string;
};

type FetchItemsType = {
	api:
		| ReturnType<typeof api.sidebar.example.queryOptions>
		| ReturnType<typeof api.sidebar.schedulers.queryOptions>
		| ReturnType<typeof api.sidebar.teachers.queryOptions>
		| ReturnType<typeof api.sidebar.students.queryOptions>
		| ReturnType<typeof api.sidebar.slots.queryOptions>
		| ReturnType<typeof api.sidebar.programs.queryOptions>
		| ReturnType<typeof api.sidebar.courses.queryOptions>
		| ReturnType<typeof api.sidebar.modules.queryOptions>
		| ReturnType<typeof api.sidebar.coupons.queryOptions>;
	getLink: (id: string) => string;
};

const FetchSideBarItems = ({ api: queryApi, getLink }: FetchItemsType) => {
	const { data, isPending } = useQuery(
		queryApi as ReturnType<typeof api.sidebar.courses.queryOptions>,
	);

	if (isPending)
		return (
			<SidebarMenuSubItem>
				<SidebarMenuSubButton className="animate-pulse">
					<LoaderIcon className="animate-spin" />
					<span>Loading...</span>
				</SidebarMenuSubButton>
			</SidebarMenuSubItem>
		);

	const items = data as SidebarItem[] | undefined;

	return items?.map((subItem) => (
		<SubItemLink
			key={subItem.id}
			title={subItem.title}
			url={getLink(subItem.id)}
			tooltip={subItem.tooltip}
		/>
	));
};
