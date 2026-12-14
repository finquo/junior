"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { MessageSquarePlusIcon, StarIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { FeedbackDialog } from "@/components/custom/feedback-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { useHasRole } from "@/hooks/role";
import { cn } from "@/lib/utils";

export function SlotRating({ slotId }: { slotId: string }) {
	const isStudent = useHasRole("student");
	const [selected, setSelected] = useState(0);
	const [hovered, setHovered] = useState(0);

	const { data: slot, isPending } = useQuery({
		...api.student.getSlot.queryOptions({ input: { id: slotId } }),
		enabled: isStudent && Boolean(slotId),
	});

	const rateSlot = useMutation(
		api.student.rateSlot.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([
					api.student.getSlot.queryKey({ input: { id: slotId } }),
					api.student.getSlots.queryKey(),
				]);
				toast.success({ title: "Thanks for rating your class" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not submit rating" });
			},
		}),
	);

	if (!isStudent || isPending || !slot) return null;

	const currentRating = slot.rating ?? selected;
	const activeStars = slot.rating ?? (hovered || selected);

	return (
		<div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<p className="font-medium text-sm">
						{slot.rating != null ? "Your class rating" : "Rate this class"}
					</p>
					<p className="text-muted-foreground text-xs">
						{slot.rating != null
							? "Thanks for sharing your rating."
							: "How was your session? Select 1 to 5 stars."}
					</p>
				</div>
				<div
					role="radiogroup"
					aria-label="Class rating"
					className="flex items-center gap-1"
					onMouseLeave={() => setHovered(0)}
				>
					{[1, 2, 3, 4, 5].map((star) => {
						const filled = star <= activeStars;
						return (
							<button
								key={star}
								type="button"
								disabled={slot.rating != null || rateSlot.isPending}
								aria-label={`Rate ${star} out of 5 stars`}
								onMouseEnter={() => {
									if (slot.rating == null) setHovered(star);
								}}
								onClick={() => {
									if (slot.rating == null) setSelected(star);
								}}
								className={cn(
									"rounded p-1 transition-colors",
									slot.rating == null
										? "cursor-pointer hover:bg-muted"
										: "cursor-default",
								)}
							>
								<StarIcon
									className={cn(
										"size-5 transition-colors",
										filled
											? "fill-amber-400 text-amber-400"
											: "text-muted-foreground",
									)}
								/>
							</button>
						);
					})}
				</div>
			</div>
			<div className="flex flex-wrap items-center justify-end gap-2">
				<FeedbackDialog type="join" reference={`slot:${slotId}`}>
					<Button variant="outline" size="sm">
						<MessageSquarePlusIcon />
						Share written feedback
					</Button>
				</FeedbackDialog>
				{slot.rating == null && (
					<Button
						size="sm"
						disabled={currentRating === 0 || rateSlot.isPending}
						onClick={() =>
							rateSlot.mutate({ id: slotId, rating: currentRating })
						}
					>
						{rateSlot.isPending && <Spinner />}
						Submit rating
					</Button>
				)}
			</div>
		</div>
	);
}
