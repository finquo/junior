import { langFlag, langName } from "language-emoji";
import { GraduationCapIcon, VideoIcon } from "lucide-react";
import { getRelateTime } from "utils";
import { BadgeGroup } from "@/components/custom/badge-group";
import { Badge } from "@/components/ui/badge";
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
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import type { API_Returns } from "@/lib/api";

type Course = NonNullable<API_Returns["student"]["getCourseMeta"]>;

export function Details({
	course,
	children,
}: {
	course: Course;
	children: React.ReactElement;
}) {
	const language = `${langFlag(course.language)} ${langName(course.language)}`;

	return (
		<>
			<CardHeader>
				<CardTitle>{course.name}</CardTitle>
				{course.description && (
					<CardDescription>{course.description}</CardDescription>
				)}
				<BadgeGroup>
					<Badge variant="secondary">{language}</Badge>
					<Badge variant={course.isExpired ? "destructive" : "success"}>
						{course.isExpired
							? "Expired"
							: course.expiresAt
								? `Accessible for next ${getRelateTime(course.expiresAt, true)}`
								: "Lifetime access"}
					</Badge>
				</BadgeGroup>
			</CardHeader>
			<CardContent>
				<ItemGroup className="flex-row">
					<Item variant="muted">
						<ItemMedia variant="icon">
							<GraduationCapIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Total Modules</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Badge>{course.moduleCount}</Badge>
						</ItemActions>
					</Item>
					<Item variant="muted">
						<ItemMedia variant="icon">
							<VideoIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Total Videos</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Badge>{course.videoCount}</Badge>
						</ItemActions>
					</Item>
				</ItemGroup>
				{children}
			</CardContent>
		</>
	);
}
