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
import type { api } from "@/hooks/api";

export type NavMainType = {
	title: string;
	items: {
		title: string;
		/** Omit to make the item only expand its sub items. */
		url?: string;
		icon?: React.ReactNode;
		isActive?: boolean;
		fetchItems?: FetchItemsType;
		subItems?: {
			icon?: React.ReactNode;
			title: string;
			url: string;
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
							tooltip={item.title}
							isActive={Boolean(item.isActive)}
						>
							<Link href={item.url as "/"}>{label}</Link>
						</SidebarMenuButton>
					) : (
						<CollapsibleTrigger asChild>
							<SidebarMenuButton
								tooltip={item.title}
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
											<SidebarMenuSubItem key={subItem.title}>
												<SidebarMenuSubButton asChild>
													<Link href={subItem.url as "/"}>
														{subItem.icon}
														<span>{subItem.title}</span>
													</Link>
												</SidebarMenuSubButton>
											</SidebarMenuSubItem>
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

type FetchItemsType = {
	api: ReturnType<typeof api.sidebar.example.queryOptions>;
	getLink: (id: string) => string;
};

const FetchSideBarItems = ({ api, getLink }: FetchItemsType) => {
	const { data, isPending } = useQuery(api);

	if (isPending)
		return (
			<SidebarMenuSubItem>
				<SidebarMenuSubButton className="animate-pulse">
					<LoaderIcon className="animate-spin" />
					<span>Loading...</span>
				</SidebarMenuSubButton>
			</SidebarMenuSubItem>
		);

	const items = data as
		| Awaited<ReturnType<FetchItemsType["api"]["queryFn"]>>
		| undefined;

	return items?.map((subItem) => (
		<SidebarMenuSubItem key={subItem.title}>
			<SidebarMenuSubButton asChild>
				<Link href={getLink(subItem.id) as "/"}>
					<span>{subItem.title}</span>
				</Link>
			</SidebarMenuSubButton>
		</SidebarMenuSubItem>
	));
};
