"use client";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "design/ui/alert-dialog";
import { Button } from "design/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "design/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "design/ui/dropdown-menu";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "design/ui/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "design/ui/popover";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "design/ui/sheet";
import { toast } from "design/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "design/ui/tooltip";
import { Row, Section } from "./section";

export function Overlays() {
	return (
		<Section title="Overlays">
			<Row>
				<Dialog>
					<DialogTrigger render={<Button />}>Dialog</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Great job!</DialogTitle>
							<DialogDescription>
								You finished today&apos;s lesson.
							</DialogDescription>
						</DialogHeader>
					</DialogContent>
				</Dialog>
				<AlertDialog>
					<AlertDialogTrigger render={<Button variant="neutral" />}>
						Alert dialog
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Leave the quiz?</AlertDialogTitle>
							<AlertDialogDescription>
								Your answers will not be saved.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Stay</AlertDialogCancel>
							<AlertDialogAction>Leave</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
				<Sheet>
					<SheetTrigger render={<Button variant="neutral" />}>
						Sheet
					</SheetTrigger>
					<SheetContent>
						<SheetHeader>
							<SheetTitle>Your badges</SheetTitle>
							<SheetDescription>Collect them all.</SheetDescription>
						</SheetHeader>
					</SheetContent>
				</Sheet>
				<Drawer>
					<DrawerTrigger render={<Button variant="neutral" />}>
						Drawer
					</DrawerTrigger>
					<DrawerContent>
						<DrawerHeader>
							<DrawerTitle>Pick a course</DrawerTitle>
							<DrawerDescription>Swipe down to close.</DrawerDescription>
						</DrawerHeader>
					</DrawerContent>
				</Drawer>
			</Row>
			<Row>
				<Popover>
					<PopoverTrigger render={<Button variant="neutral" />}>
						Popover
					</PopoverTrigger>
					<PopoverContent>Hi there, explorer!</PopoverContent>
				</Popover>
				<Tooltip>
					<TooltipTrigger render={<Button variant="neutral" />}>
						Tooltip
					</TooltipTrigger>
					<TooltipContent>Tip: hover me</TooltipContent>
				</Tooltip>
				<HoverCard>
					<HoverCardTrigger render={<Button variant="neutral" />}>
						Hover card
					</HoverCardTrigger>
					<HoverCardContent>Mentor: Asha, money expert.</HoverCardContent>
				</HoverCard>
				<DropdownMenu>
					<DropdownMenuTrigger render={<Button variant="neutral" />}>
						Menu
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						<DropdownMenuItem>Profile</DropdownMenuItem>
						<DropdownMenuItem>Courses</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem>Log out</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				<Button
					onClick={() =>
						toast.add({
							title: "Star earned!",
							description: "You watched a full video.",
						})
					}
				>
					Toast
				</Button>
			</Row>
		</Section>
	);
}
