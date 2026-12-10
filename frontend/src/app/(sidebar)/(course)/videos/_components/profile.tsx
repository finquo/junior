"use client";

import {
	ArrowUpRightIcon,
	CircleAlertIcon,
	PenIcon,
	PlayIcon,
	TimerIcon,
	Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { sileo as toast } from "sileo";
import { getRelateTime } from "utils";
import { CopyButton } from "@/components/copy";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { api, refetchAPIs } from "@/hooks/api";
import { MutationButton } from "@/hooks/button";
import { useHasRole } from "@/hooks/role";
import type { API_Returns } from "@/lib/api";
import { VideoDeleteButton } from "../../_components/content-actions";
import { VideoUpdateForm } from "../../_components/video-update";

type VideoData = API_Returns["core"]["video"]["get"];

export function VideoProfile({ data }: { data: VideoData }) {
	const canEditContent = useHasRole(["admin", "scheduler"]);

	let thumbnail = (
		<Alert variant="destructive">
			<CircleAlertIcon />
			<AlertTitle>No thumbnail</AlertTitle>
			<AlertDescription>
				No image has been uploaded or captured for this video yet. A picked
				frame can take a few minutes to appear after upload.
			</AlertDescription>
		</Alert>
	);
	if (data.thumbnailUrl) {
		thumbnail = (
			<img
				src={data.thumbnailUrl}
				alt={`${data.name} thumbnail`}
				className="rounded-lg"
			/>
		);
	}

	const duration =
		data.duration === null
			? "Not synced yet"
			: new Date(data.duration * 1000).toISOString().slice(11, 19);

	return (
		<Card>
			<CardHeader>
				<CardTitle>{data.name}</CardTitle>
				<CardDescription>{data.description}</CardDescription>
				<CardAction>
					<ButtonGroup>
						<Button asChild>
							<Link href={`/stream/${data.id}` as "/"}>
								<PlayIcon />
								Watch
							</Link>
						</Button>
						<Button variant="outline" asChild>
							<Link href={`/modules/${data.module}` as "/"}>
								Back to Module
							</Link>
						</Button>
						<Button variant="outline" asChild>
							<Link href={`/courses/${data.course}` as "/"}>
								<ArrowUpRightIcon />
								Course
							</Link>
						</Button>
						{canEditContent && (
							<>
								{data.duration === null && (
									<MutationButton
										api={api.stream.syncDuration.mutationOptions({
											onSuccess: () => {
												refetchAPIs([
													api.core.video.get.queryKey({
														input: { id: data.id },
													}),
												]);
												toast.success({ title: "Video length updated" });
											},
										})}
										mutate={(mutate) => (
											<Button
												variant="outline"
												onClick={() => mutate({ videoId: data.id })}
											>
												<TimerIcon />
												Sync Length
											</Button>
										)}
										isPending={
											<Button variant="outline" disabled>
												<Spinner />
												Syncing
											</Button>
										}
									/>
								)}
								<VideoUpdateForm courseId={data.course} video={data}>
									<Button variant="outline">
										<PenIcon />
										Edit
									</Button>
								</VideoUpdateForm>
								<VideoDeleteButton
									videoId={data.id}
									courseId={data.course}
									moduleId={data.module}
									name={data.name}
								>
									<Button variant="destructive" size="icon">
										<Trash2Icon />
									</Button>
								</VideoDeleteButton>
							</>
						)}
					</ButtonGroup>
				</CardAction>
			</CardHeader>
			<CardContent>{thumbnail}</CardContent>
			<CardContent>
				<Table>
					<TableBody>
						<TableRow>
							<TableCell className="font-medium">Video ID</TableCell>
							<TableCell>{data.id}</TableCell>
							<TableCell>
								<CopyButton
									text={() => data.id}
									label="Video ID"
									variant="outline"
									size="icon"
								/>
							</TableCell>
						</TableRow>
						<TableRow>
							<TableCell className="font-medium">Module</TableCell>
							<TableCell>
								<Button variant="link" asChild className="h-auto p-0">
									<Link href={`/modules/${data.module}` as "/"}>
										{data.moduleName}
									</Link>
								</Button>
							</TableCell>
						</TableRow>
						<TableRow>
							<TableCell className="font-medium">Course</TableCell>
							<TableCell>
								<Button variant="link" asChild className="h-auto p-0">
									<Link href={`/courses/${data.course}` as "/"}>
										{data.courseName}
									</Link>
								</Button>
							</TableCell>
						</TableRow>
						<TableRow>
							<TableCell className="font-medium">Length</TableCell>
							<TableCell>{duration}</TableCell>
						</TableRow>
						<TableRow>
							<TableCell className="font-medium">Created</TableCell>
							<TableCell>{getRelateTime(data.createdAt)} ago</TableCell>
						</TableRow>
						<TableRow>
							<TableCell className="font-medium">Last Updated</TableCell>
							<TableCell>{getRelateTime(data.updatedAt)} ago</TableCell>
						</TableRow>
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
