"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { PackageIcon } from "lucide-react";
import type { API_Returns } from "@/lib/api";

type ProgramData = NonNullable<API_Returns["student"]["getProgram"]>;

function MaterialsDialog({ program }: { program: ProgramData }) {
	return (
		<Dialog>
			<DialogTrigger render={<Button variant="amber" />}>
				<PackageIcon />
				Open materials
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Your Materials</DialogTitle>
					<DialogDescription>
						Worksheets and other things you'll use in your classes.
					</DialogDescription>
				</DialogHeader>
				<ItemGroup>
					{program.materials.map((material) => {
						const lessonWord =
							material.lessons.length === 1 ? "lesson" : "lessons";

						return (
							<Item key={material.id} className="bg-secondary-background">
								<ItemMedia variant="icon">
									<PackageIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{material.name}</ItemTitle>
								</ItemContent>
								<ItemActions>
									<Badge variant="main">
										{material.lessons.length} {lessonWord}
									</Badge>
								</ItemActions>
							</Item>
						);
					})}
				</ItemGroup>
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function MaterialsCard({ program }: { program: ProgramData }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Your materials</CardTitle>
				<CardDescription>
					Worksheets and materials you'll use during your program.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Item>
					<ItemMedia variant="icon">
						<PackageIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>Program materials</ItemTitle>
						<ItemDescription>
							Open the list to see everything you need for your lessons.
						</ItemDescription>
					</ItemContent>
					<ItemActions>
						<MaterialsDialog program={program} />
					</ItemActions>
				</Item>
			</CardContent>
		</Card>
	);
}
