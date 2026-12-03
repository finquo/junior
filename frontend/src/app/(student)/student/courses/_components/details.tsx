import { Badge } from "design/ui/badge";
import {
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { langFlag, langName } from "language-emoji";
import { GraduationCapIcon, VideoIcon } from "lucide-react";
import { getRelateTime } from "utils";
import type { API_Returns } from "@/lib/api";
import { BadgeGroup } from "../../../_components/badge-group";
import { CourseCertificateDialog } from "./certificate-dialog";

type Course = NonNullable<API_Returns["student"]["getCourseMeta"]>;

function getAccessLabel(course: Course) {
	if (course.isExpired) return "Expired";
	if (course.expiresAt)
		return `Accessible for next ${getRelateTime(course.expiresAt, true)}`;
	return "Lifetime access";
}

export function Details({
	course,
	children,
}: {
	course: Course;
	children?: React.ReactNode;
}) {
	const language = `${langFlag(course.language)} ${langName(course.language)}`;
	const accessLabel = getAccessLabel(course);
	const accessVariant = course.isExpired ? "orange" : "teal";

	return (
		<>
			<CardHeader>
				<CardTitle>{course.name}</CardTitle>
				{course.description && (
					<CardDescription>{course.description}</CardDescription>
				)}
				<BadgeGroup>
					<Badge variant="violet">{language}</Badge>
					<Badge variant={accessVariant}>{accessLabel}</Badge>
				</BadgeGroup>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<ItemGroup className="flex-row">
					<Item>
						<ItemMedia variant="icon">
							<GraduationCapIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Total Modules</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Badge variant="amber">{course.moduleCount}</Badge>
						</ItemActions>
					</Item>
					<Item>
						<ItemMedia variant="icon">
							<VideoIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Total Videos</ItemTitle>
						</ItemContent>
						<ItemActions>
							<Badge variant="main">{course.videoCount}</Badge>
						</ItemActions>
					</Item>
				</ItemGroup>
				{children}
			</CardContent>
			{course.completed && (
				<CardFooter>
					<CourseCertificateDialog enrollmentId={course.enrollmentId} />
				</CardFooter>
			)}
		</>
	);
}
