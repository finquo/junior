"use client";

import { useQuery } from "@tanstack/react-query";
import { ListChecksIcon } from "lucide-react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/hooks/api";

const NO_QUIZ = "none";

export function VideoQuizSelect({
	id = "video-quiz",
	moduleId,
	value,
	onValueChange,
	disabled,
}: {
	id?: string;
	moduleId: string;
	value?: string | null;
	onValueChange: (value: string | undefined) => void;
	disabled?: boolean;
}) {
	const { data, isPending } = useQuery(
		api.core.module.get.queryOptions({ input: { id: moduleId } }),
	);
	const quiz = data?.quiz ?? [];

	return (
		<Field>
			<FieldLabel htmlFor={id}>Quiz</FieldLabel>
			<Select
				value={value ?? NO_QUIZ}
				disabled={disabled || isPending}
				onValueChange={(next) => {
					onValueChange(next === NO_QUIZ ? undefined : next);
				}}
			>
				<SelectTrigger id={id} className="w-full min-w-[200px]">
					{isPending ? (
						<Skeleton className="h-4 w-full max-w-40" />
					) : (
						<SelectValue
							placeholder="Select a quiz"
							children={(quizId: string) => (
								<span>
									{quiz.find((question) => question.id === quizId)?.question ??
										"No quiz"}
								</span>
							)}
						/>
					)}
				</SelectTrigger>
				<SelectContent alignItemWithTrigger={false}>
					<SelectGroup>
						<SelectLabel>Module Quiz</SelectLabel>
						<SelectItem value={NO_QUIZ}>No quiz</SelectItem>
						{quiz.length === 0 ? (
							<SelectItem value="empty" disabled>
								No quiz questions in this module
							</SelectItem>
						) : (
							quiz.map((question) => (
								<SelectItem key={question.id} value={question.id}>
									<span className="flex items-center gap-2">
										<ListChecksIcon className="size-4 text-muted-foreground" />
										<span>{question.question}</span>
									</span>
								</SelectItem>
							))
						)}
					</SelectGroup>
				</SelectContent>
			</Select>
			<FieldDescription>
				Optional. The quiz shown when the video reaches the try-at time.
			</FieldDescription>
		</Field>
	);
}
