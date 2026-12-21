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
import { ProfileTable } from "@/components/custom/profile-table";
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
	const videoData = {
		video_id: data.id,
		module: data.moduleName,
		course: data.courseName,
		length: duration,
		created: data.createdAt,
		last_updated: data.updatedAt,
	};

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
				<ProfileTable
					data={videoData}
					override={{
						module: () => (
							<Button variant="link" asChild className="h-auto p-0">
								<Link href={`/modules/${data.module}` as "/"}>
									{data.moduleName}
								</Link>
							</Button>
						),
						course: () => (
							<Button variant="link" asChild className="h-auto p-0">
								<Link href={`/courses/${data.course}` as "/"}>
									{data.courseName}
								</Link>
							</Button>
						),
					}}
				/>
			</CardContent>
		</Card>
	);
}
