"use client";

import type { Quiz } from "backend/config";
import { GripIcon } from "lucide-react";
import { useState } from "react";
import {
	Sortable,
	SortableItem,
	SortableItemHandle,
} from "@/components/reui/sortable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";

export function QuizOrderDialog({
	quiz,
	onSave,
	isSaving,
	children,
}: {
	quiz: Quiz[];
	onSave: (quizIds: string[]) => Promise<unknown>;
	isSaving?: boolean;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const initialIds = quiz.map((question) => question.id);
	const initialKey = initialIds.join("|");
	const [orderState, setOrderState] = useState<{
		key: string;
		ids: string[];
	} | null>(null);
	const ids = orderState?.key === initialKey ? orderState.ids : initialIds;
	const byId = new Map(quiz.map((question) => [question.id, question]));

	const handleOpenChange = (next: boolean) => {
		setOpen(next);
		if (!next) setOrderState(null);
	};

	const handleSave = async () => {
		try {
			await onSave(ids);
		} catch {
			return;
		}
		setOpen(false);
		setOrderState(null);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Order Quiz</DialogTitle>
					<DialogDescription>
						Drag the questions to change the order students see.
					</DialogDescription>
				</DialogHeader>

				{quiz.length === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<GripIcon />
							</EmptyMedia>
							<EmptyTitle>No quiz questions</EmptyTitle>
							<EmptyDescription>
								Add a question before changing the order.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<Sortable
						value={ids}
						onValueChange={(next) =>
							setOrderState({ key: initialKey, ids: next })
						}
						getItemValue={(id) => id}
						strategy="vertical"
						className="space-y-3"
					>
						{ids.map((id) => {
							const question = byId.get(id);
							if (!question) return null;

							return (
								<SortableItem key={id} value={id}>
									<Item variant="outline">
										<SortableItemHandle className="opacity-40">
											<GripIcon />
										</SortableItemHandle>
										<ItemContent>
											<ItemTitle>{question.question}</ItemTitle>
										</ItemContent>
										<ItemActions>
											<Badge variant="secondary">{question.type}</Badge>
										</ItemActions>
									</Item>
								</SortableItem>
							);
						})}
					</Sortable>
				)}

				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => handleOpenChange(false)}
					>
						Cancel
					</Button>
					<Button type="button" onClick={handleSave} disabled={isSaving}>
						{isSaving ? <Spinner /> : <GripIcon />}
						Save Order
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
