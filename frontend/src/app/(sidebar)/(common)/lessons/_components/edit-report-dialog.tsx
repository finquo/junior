"use client";

import { useMutation } from "@tanstack/react-query";
import {
	type LessonReport,
	lessonReportFields,
	lessonReportSchema,
} from "backend/config";
import {
	FileTextIcon,
	GripIcon,
	PlusIcon,
	SaveIcon,
	SkipForwardIcon,
	Trash2Icon,
	XIcon,
} from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import {
	Sortable,
	SortableItem,
	SortableItemHandle,
} from "@/components/reui/sortable";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

const REPORT_TABS = [
	...lessonReportFields,
	{ key: "buzzwords" as const, label: "Buzzwords" },
];

const toItems = (items?: string[] | null) =>
	(items ?? []).map((text) => ({ id: crypto.randomUUID(), text }));

const toDraft = (report?: LessonReport | null) => ({
	topicsCovered: toItems(report?.topicsCovered),
	highlights: toItems(report?.highlights),
	learningOutcomes: toItems(report?.learningOutcomes),
	activitiesDone: toItems(report?.activitiesDone),
	homework: toItems(report?.homework),
	buzzwords:
		report?.buzzwords?.map((item) => ({
			id: crypto.randomUUID(),
			...item,
		})) ?? [],
});

export function EditLessonReportDialog({
	lesson,
	children,
}: {
	lesson: NonNullable<API_Returns["core"]["lesson"]["get"]>;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<string>(REPORT_TABS[0].key);
	const [draft, setDraft] = useState(() => toDraft(lesson.report));
	const [errors, setErrors] = useState<string[]>([]);

	const { mutate, isPending } = useMutation(
		api.core.lesson.update.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.lesson.get.queryKey({ input: { id: lesson.id } }),
				]);
				toast.success({ title: "Lesson report defaults saved" });
				setOpen(false);
				setErrors([]);
			},
			onError: (err) => {
				toast.error({
					title: "Failed to save lesson report",
					description: err.message,
				});
			},
		}),
	);

	const currentIndex = REPORT_TABS.findIndex((tab) => tab.key === activeTab);
	const nextTab =
		currentIndex >= 0 && currentIndex < REPORT_TABS.length - 1
			? REPORT_TABS[currentIndex + 1]
			: null;

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (nextOpen) {
			setActiveTab(REPORT_TABS[0].key);
			setDraft(toDraft(lesson.report));
			setErrors([]);
		}
	};

	const handleSave = () => {
		const raw: LessonReport = {};

		for (const { key } of lessonReportFields) {
			const items = draft[key].map((item) => item.text.trim()).filter(Boolean);
			if (items.length > 0) raw[key] = items;
		}

		const buzzwords = draft.buzzwords
			.map((item) => ({
				word: item.word.trim(),
				weight: Number(item.weight),
			}))
			.filter((item) => item.word.length > 0);
		if (buzzwords.length > 0) raw.buzzwords = buzzwords;

		const parsed = lessonReportSchema.safeParse(raw);
		if (!parsed.success) {
			setErrors(
				parsed.error.issues.map(
					(issue) => `${issue.path.join(".") || "report"}: ${issue.message}`,
				),
			);
			return;
		}

		mutate({
			id: lesson.id,
			report: Object.keys(parsed.data).length > 0 ? parsed.data : null,
		});
	};

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
			<AlertDialogContent className="data-[size=default]:max-w-[95vw] data-[size=default]:sm:max-w-2xl">
				<AlertDialogHeader>
					<AlertDialogTitle>
						<FileTextIcon className="mr-2 inline size-4" />
						Lesson Report Defaults
					</AlertDialogTitle>
					<AlertDialogDescription>
						Fill in any sections you want to predefine for this lesson, skip the
						rest, and save.
					</AlertDialogDescription>
				</AlertDialogHeader>

				<Tabs value={activeTab} onValueChange={setActiveTab}>
					<TabsList className="w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto">
						{REPORT_TABS.map(({ key, label }) => (
							<TabsTrigger key={key} value={key}>
								{label}
							</TabsTrigger>
						))}
					</TabsList>

					{lessonReportFields.map(({ key, label }) => (
						<TabsContent key={key} value={key} className="pt-2">
							<Field>
								<div className="flex items-center justify-between gap-2">
									<FieldLabel>{label}</FieldLabel>
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={isPending}
										onClick={() => {
											setDraft((prev) => ({
												...prev,
												[key]: [
													...prev[key],
													{ id: crypto.randomUUID(), text: "" },
												],
											}));
											if (errors.length > 0) setErrors([]);
										}}
									>
										<PlusIcon />
										Add
									</Button>
								</div>
								{draft[key].length === 0 ? (
									<FieldDescription>
										No items. Click Add to enter {label.toLowerCase()}, or skip
										to leave AI-generated.
									</FieldDescription>
								) : (
									<ScrollArea className="h-96 pr-3">
										<Sortable
											value={draft[key]}
											onValueChange={(next) =>
												setDraft((prev) => ({ ...prev, [key]: next }))
											}
											getItemValue={(item) => item.id}
											strategy="vertical"
											className="flex flex-col gap-1.5"
										>
											{draft[key].map((item) => (
												<SortableItem
													key={item.id}
													value={item.id}
													disabled={isPending}
												>
													<InputGroup>
														<InputGroupAddon align="inline-start">
															<SortableItemHandle asChild>
																<InputGroupButton
																	size="icon-xs"
																	aria-label="Drag to reorder"
																	disabled={isPending}
																>
																	<GripIcon />
																</InputGroupButton>
															</SortableItemHandle>
														</InputGroupAddon>
														<InputGroupInput
															value={item.text}
															placeholder={`Enter ${label.toLowerCase()} item`}
															disabled={isPending}
															onChange={(e) => {
																setDraft((prev) => ({
																	...prev,
																	[key]: prev[key].map((entry) =>
																		entry.id === item.id
																			? { ...entry, text: e.target.value }
																			: entry,
																	),
																}));
																if (errors.length > 0) setErrors([]);
															}}
														/>
														<InputGroupAddon align="inline-end">
															<InputGroupButton
																size="icon-xs"
																aria-label="Clear item"
																disabled={isPending || !item.text}
																onClick={() =>
																	setDraft((prev) => ({
																		...prev,
																		[key]: prev[key].map((entry) =>
																			entry.id === item.id
																				? { ...entry, text: "" }
																				: entry,
																		),
																	}))
																}
															>
																<XIcon />
															</InputGroupButton>
															<InputGroupButton
																size="icon-xs"
																aria-label="Delete item"
																disabled={isPending}
																onClick={() =>
																	setDraft((prev) => ({
																		...prev,
																		[key]: prev[key].filter(
																			(entry) => entry.id !== item.id,
																		),
																	}))
																}
															>
																<Trash2Icon />
															</InputGroupButton>
														</InputGroupAddon>
													</InputGroup>
												</SortableItem>
											))}
										</Sortable>
									</ScrollArea>
								)}
							</Field>
						</TabsContent>
					))}

					<TabsContent value="buzzwords" className="pt-2">
						<Field>
							<div className="flex items-center justify-between gap-2">
								<FieldLabel>Buzzwords</FieldLabel>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isPending}
									onClick={() =>
										setDraft((prev) => ({
											...prev,
											buzzwords: [
												...prev.buzzwords,
												{ id: crypto.randomUUID(), word: "", weight: 5 },
											],
										}))
									}
								>
									<PlusIcon />
									Add
								</Button>
							</div>
							{draft.buzzwords.length === 0 ? (
								<FieldDescription>
									No default buzzwords set. Click Add to include buzzwords
									(weight 1–10), or skip.
								</FieldDescription>
							) : (
								<ScrollArea className="h-96 pr-3">
									<Sortable
										value={draft.buzzwords}
										onValueChange={(next) =>
											setDraft((prev) => ({ ...prev, buzzwords: next }))
										}
										getItemValue={(item) => item.id}
										strategy="vertical"
										className="flex flex-col gap-1.5"
									>
										{draft.buzzwords.map((item) => (
											<SortableItem
												key={item.id}
												value={item.id}
												disabled={isPending}
											>
												<div className="flex items-center gap-2">
													<InputGroup>
														<InputGroupAddon align="inline-start">
															<SortableItemHandle asChild>
																<InputGroupButton
																	size="icon-xs"
																	aria-label="Drag to reorder"
																	disabled={isPending}
																>
																	<GripIcon />
																</InputGroupButton>
															</SortableItemHandle>
														</InputGroupAddon>
														<InputGroupInput
															value={item.word}
															placeholder="Word or phrase"
															disabled={isPending}
															onChange={(e) =>
																setDraft((prev) => ({
																	...prev,
																	buzzwords: prev.buzzwords.map((bw) =>
																		bw.id === item.id
																			? { ...bw, word: e.target.value }
																			: bw,
																	),
																}))
															}
														/>
														<InputGroupAddon align="inline-end">
															<InputGroupButton
																size="icon-xs"
																aria-label="Clear buzzword"
																disabled={isPending || !item.word}
																onClick={() =>
																	setDraft((prev) => ({
																		...prev,
																		buzzwords: prev.buzzwords.map((bw) =>
																			bw.id === item.id
																				? { ...bw, word: "" }
																				: bw,
																		),
																	}))
																}
															>
																<XIcon />
															</InputGroupButton>
															<InputGroupButton
																size="icon-xs"
																aria-label="Delete buzzword"
																disabled={isPending}
																onClick={() =>
																	setDraft((prev) => ({
																		...prev,
																		buzzwords: prev.buzzwords.filter(
																			(bw) => bw.id !== item.id,
																		),
																	}))
																}
															>
																<Trash2Icon />
															</InputGroupButton>
														</InputGroupAddon>
													</InputGroup>
													<Input
														type="number"
														min={1}
														max={10}
														value={item.weight}
														className="h-8 w-18 shrink-0"
														disabled={isPending}
														onChange={(e) =>
															setDraft((prev) => ({
																...prev,
																buzzwords: prev.buzzwords.map((bw) =>
																	bw.id === item.id
																		? { ...bw, weight: Number(e.target.value) }
																		: bw,
																),
															}))
														}
													/>
												</div>
											</SortableItem>
										))}
									</Sortable>
								</ScrollArea>
							)}
						</Field>
					</TabsContent>
				</Tabs>

				{errors.length > 0 && (
					<FieldError errors={errors.map((message) => ({ message }))} />
				)}

				<AlertDialogFooter>
					<AlertDialogCancel size="sm" disabled={isPending}>
						Cancel
					</AlertDialogCancel>
					{nextTab && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isPending}
							onClick={() => setActiveTab(nextTab.key)}
						>
							<SkipForwardIcon />
							Skip
						</Button>
					)}
					<Button size="sm" disabled={isPending} onClick={handleSave}>
						{isPending ? <Spinner /> : <SaveIcon />}
						Save
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
