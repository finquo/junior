import { CircleAlertIcon, InfoIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";

export function StudentStateCard({
	tone = "info",
	title,
	description,
}: {
	tone?: "error" | "info";
	title: string;
	description: string;
}) {
	const Icon = tone === "error" ? CircleAlertIcon : InfoIcon;
	const iconClassName =
		tone === "error" ? "bg-destructive/10 text-destructive" : undefined;

	return (
		<Card>
			<CardContent>
				<Empty>
					<EmptyHeader>
						<EmptyMedia variant="icon" className={iconClassName}>
							<Icon />
						</EmptyMedia>
						<EmptyTitle>{title}</EmptyTitle>
						<EmptyDescription>{description}</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</CardContent>
		</Card>
	);
}

export function StudentErrorCard({
	title = "We couldn't load this",
	description = "Please refresh the page and try again.",
}: {
	title?: string;
	description?: string;
}) {
	return (
		<StudentStateCard tone="error" title={title} description={description} />
	);
}
