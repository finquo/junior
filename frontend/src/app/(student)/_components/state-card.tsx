import { Card, CardContent } from "design/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { CircleAlertIcon, InfoIcon } from "lucide-react";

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

	return (
		<Card>
			<CardContent>
				<Empty>
					<EmptyHeader>
						<EmptyMedia variant="icon">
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
