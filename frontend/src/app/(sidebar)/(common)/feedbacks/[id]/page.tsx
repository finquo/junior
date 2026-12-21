"use client";

import { useMutation } from "@tanstack/react-query";
import type { FeedbackStatusZod } from "backend/db";
import { ArrowLeftIcon, CheckIcon, MessageSquareTextIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { sileo as toast } from "sileo";
import { getRelateTime } from "utils";
import { CopyButton } from "@/components/copy";
import { ProfileTable } from "@/components/custom/profile-table";
import Loader from "@/components/loader";
import { ProfileCard } from "@/components/profile";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";

type Feedback = NonNullable<API_Returns["feedback"]["get"]>;

const statusBadge: Record<
	(typeof FeedbackStatusZod.options)[number],
	"success" | "warning" | "outline"
> = {
	pending: "warning",
	resolved: "success",
	unresolvable: "outline",
};

function StatusActions({ feedback }: { feedback: Feedback }) {
	const { mutate, isPending } = useMutation(
		api.feedback.resolve.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.feedback.list.queryKey(),
					api.feedback.get.queryKey({ input: { id: feedback.id } }),
				]);
				toast.success({ title: "Status updated" });
			},
			onError: (error) =>
				toast.error({
					title: error.message || "Failed to update status",
				}),
		}),
	);

	return (
		<ButtonGroup>
			{isPending && (
				<Button variant="outline" size="icon" disabled>
					<Spinner />
				</Button>
			)}
			{feedback.status !== "resolved" && (
				<Button
					variant="secondary"
					disabled={isPending}
					onClick={() => mutate({ id: feedback.id, status: "resolved" })}
				>
					<CheckIcon />
					Resolve
				</Button>
			)}
			{feedback.status !== "unresolvable" && (
				<Button
					variant="outline"
					disabled={isPending}
					onClick={() => mutate({ id: feedback.id, status: "unresolvable" })}
				>
					Unresolvable
				</Button>
			)}
			{feedback.status !== "pending" && (
				<Button
					variant="ghost"
					disabled={isPending}
					onClick={() => mutate({ id: feedback.id, status: "pending" })}
				>
					Reopen
				</Button>
			)}
		</ButtonGroup>
	);
}

function FeedbackProfile({ feedback }: { feedback: Feedback }) {
	if (!feedback.userId) {
		return (
			<Alert>
				<AlertTitle>Anonymous feedback</AlertTitle>
				<AlertDescription>
					This feedback was submitted without a signed-in account.
				</AlertDescription>
			</Alert>
		);
	}

	return (
		<FetchUser id={feedback.userId} isPending={<Loader />}>
			{(user) => <ProfileCard user={user} />}
		</FetchUser>
	);
}

function FeedbackDetails({ feedback }: { feedback: Feedback }) {
	return (
		<ProfileTable
			data={{
				type: feedback.type,
				status: feedback.status,
				reference: feedback.ref,
				submitted: feedback.createdAt,
				resolved_by: feedback.resolvedBy,
			}}
			override={{
				type: (type) => <Badge variant="outline">{type}</Badge>,
				status: (status) => (
					<Badge variant={statusBadge[status]}>{status}</Badge>
				),
				reference: (ref) =>
					ref && (
						<>
							<span>{ref}</span>
							<CopyButton
								text={() => ref}
								label="Reference"
								variant="ghost"
								size="icon-sm"
							/>
						</>
					),
				submitted: (createdAt) => (
					<Badge variant="outline">
						{getRelateTime(new Date(createdAt))} ago
					</Badge>
				),
				resolved_by: (resolvedBy) =>
					resolvedBy && (
						<FetchUser
							id={resolvedBy}
							isPending={<Spinner />}
							notFound="Unknown user"
						>
							{(user) => user.name}
						</FetchUser>
					),
			}}
		/>
	);
}

function FeedbackView({ feedback }: { feedback: Feedback }) {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Feedback</FrameTitle>
				<FrameDescription>{feedback.content}</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						<Button asChild variant="outline">
							<Link href="/feedbacks">
								<ArrowLeftIcon />
								List
							</Link>
						</Button>
						<StatusActions feedback={feedback} />
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<Item variant="outline">
					<ItemMedia variant="icon">
						<MessageSquareTextIcon />
					</ItemMedia>
					<ItemContent>
						<ItemDescription>{feedback.content}</ItemDescription>
					</ItemContent>
				</Item>
				<FeedbackDetails feedback={feedback} />
				<FeedbackProfile feedback={feedback} />
			</FramePanel>
		</Frame>
	);
}

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Feedback"
			api={api.feedback.get.queryOptions({ input: { id } })}
		>
			{(feedback) => <FeedbackView feedback={feedback} />}
		</LoadQuery>
	);
}
