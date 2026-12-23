"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
	lessonReportFields,
	type MeetingSummary,
	meetingSummarySchema,
} from "backend/config";
import {
	CircleAlertIcon,
	DownloadIcon,
	PlusIcon,
	SaveIcon,
	SkipForwardIcon,
	Trash2Icon,
	XIcon,
} from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { RenderWhenRole } from "@/hooks/role";

const SUMMARY_TABS = [
	...lessonReportFields,
	{ key: "buzzwords" as const, label: "Buzzwords" },
];

const toDraft = (summary: MeetingSummary) => ({
	topicsCovered: [...summary.topicsCovered],
	highlights: [...summary.highlights],
	learningOutcomes: [...summary.learningOutcomes],
	activitiesDone: [...summary.activitiesDone],
	homework: [...summary.homework],
	buzzwords: summary.buzzwords.map((item) => ({ ...item })),
});

export function EditSummaryDialog({
	id,
	index,
	lessonId,
	path = "summary/chunks.json",
	children,
}: {
	id: string;
	index: number;
	lessonId: string;
	path?: "summary/main.json" | "summary/chunks.json";
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<string>(SUMMARY_TABS[0].key);
	const [draft, setDraft] = useState<ReturnType<typeof toDraft> | null>(null);
	const [validationErrors, setValidationErrors] = useState<string[]>([]);

	const { data, isPending, isError, error } = useQuery({
		...api.media.getSummary.queryOptions({
			input: { id, path },
		}),
		enabled: open,
	});

	const { data: lesson } = useQuery({
		...api.core.lesson.get.queryOptions({
			input: { id: lessonId },
		}),
		enabled: open && Boolean(lessonId),
	});

	const { mutate, isPending: isSaving } = useMutation(
		api.media.saveSummary.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.media.meta.queryKey({ input: { id, index } }),
					api.media.getSummary.queryKey({ input: { id, path } }),
					api.core.slot.get.queryKey({ input: { id } }),
				]);
				toast.success({ title: "Summary saved" });
				setOpen(false);
				setDraft(null);
				setValidationErrors([]);
			},
			onError: (err) => {
				toast.error({
					title: "Failed to save summary",
					description: err.message,
				});
			},
		}),
	);

	const parsedSummary = data?.summary
		? meetingSummarySchema.safeParse(data.summary)
		: null;
	const baseSummary = parsedSummary?.success ? parsedSummary.data : null;
	const activeDraft = draft ?? (baseSummary ? toDraft(baseSummary) : null);
	const lessonReport = lesson?.report ?? null;

	const currentIndex = SUMMARY_TABS.findIndex((tab) => tab.key === activeTab);
	const nextTab =
		currentIndex >= 0 && currentIndex < SUMMARY_TABS.length - 1
			? SUMMARY_TABS[currentIndex + 1]
			: null;

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (nextOpen) {
			setActiveTab(SUMMARY_TABS[0].key);
		} else {
			setDraft(null);
			setValidationErrors([]);
		}
	};

	const updateDraft = (
		updater: (
			current: ReturnType<typeof toDraft>,
		) => ReturnType<typeof toDraft>,
	) => {
		if (!activeDraft) return;
		setDraft(updater(activeDraft));
		if (validationErrors.length > 0) setValidationErrors([]);
	};

	const handleSave = () => {
		if (!baseSummary || !activeDraft) return;

		const candidate: MeetingSummary = {
			...baseSummary,
			topicsCovered: activeDraft.topicsCovered
				.map((item) => item.trim())
				.filter(Boolean),
			highlights: activeDraft.highlights
				.map((item) => item.trim())
				.filter(Boolean),
			learningOutcomes: activeDraft.learningOutcomes
				.map((item) => item.trim())
				.filter(Boolean),
			activitiesDone: activeDraft.activitiesDone
				.map((item) => item.trim())
				.filter(Boolean),
			homework: activeDraft.homework.map((item) => item.trim()).filter(Boolean),
			buzzwords: activeDraft.buzzwords
				.map((item) => ({
					word: item.word.trim(),
					weight: Number(item.weight),
				}))
				.filter((item) => item.word.length > 0),
		};

		const result = meetingSummarySchema.safeParse(candidate);
		if (!result.success) {
			setValidationErrors(
				result.error.issues.map(
					(issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
				),
			);
			return;
		}

		setValidationErrors([]);
		mutate({ id, path, summary: result.data });
	};

	return (
		<RenderWhenRole role={["admin", "scheduler"]}>
			<AlertDialog open={open} onOpenChange={handleOpenChange}>
				<AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
				<AlertDialogContent className="data-[size=default]:max-w-[95vw] data-[size=default]:sm:max-w-2xl">
					<AlertDialogHeader>
						<AlertDialogTitle>Edit Summary</AlertDialogTitle>
						<AlertDialogDescription>
							Step through {path} sections, pull lesson defaults, skip, and
							save.
						</AlertDialogDescription>
					</AlertDialogHeader>

					{isPending && (
						<Field>
							<FieldDescription>
								<Spinner /> Loading summary...
							</FieldDescription>
						</Field>
					)}

					{isError && (
						<Alert variant="destructive">
							<CircleAlertIcon />
							<AlertTitle>Failed to load summary</AlertTitle>
							<AlertDescription>{error.message}</AlertDescription>
						</Alert>
					)}

					{!isPending && !isError && activeDraft && (
						<Tabs value={activeTab} onValueChange={setActiveTab}>
							<TabsList className="h-auto w-full flex-wrap justify-start">
								{SUMMARY_TABS.map(({ key, label }) => (
									<TabsTrigger key={key} value={key}>
										{label}
									</TabsTrigger>
								))}
							</TabsList>

							{lessonReportFields.map(({ key, label }) => {
								const lessonValues = lessonReport?.[key];
								return (
									<TabsContent key={key} value={key} className="pt-2">
										<Field>
											<div className="flex items-center justify-between gap-2">
												<FieldLabel>{label}</FieldLabel>
												<div className="flex items-center gap-1.5">
													<Button
														type="button"
														variant="outline"
														size="sm"
														disabled={isSaving || !lessonValues?.length}
														onClick={() =>
															updateDraft((current) => ({
																...current,
																[key]: [...(lessonValues ?? [])],
															}))
														}
													>
														<DownloadIcon />
														Lesson default
													</Button>
													<Button
														type="button"
														variant="outline"
														size="sm"
														disabled={isSaving}
														onClick={() =>
															updateDraft((current) => ({
																...current,
																[key]: [...current[key], ""],
															}))
														}
													>
														<PlusIcon />
														Add
													</Button>
												</div>
											</div>
											{activeDraft[key].length === 0 ? (
												<FieldDescription>
													No items. Click Add, pull from lesson defaults, or
													skip.
												</FieldDescription>
											) : (
												<ScrollArea className="h-96 pr-3">
													<div className="flex flex-col gap-1.5">
														{activeDraft[key].map((item, idx) => (
															<InputGroup key={idx}>
																<InputGroupInput
																	value={item}
																	placeholder={`Enter ${label.toLowerCase()} item`}
																	disabled={isSaving}
																	onChange={(e) =>
																		updateDraft((current) => ({
																			...current,
																			[key]: current[key].map((entry, i) =>
																				i === idx ? e.target.value : entry,
																			),
																		}))
																	}
																/>
																<InputGroupAddon align="inline-end">
																	<InputGroupButton
																		size="icon-xs"
																		aria-label="Clear item"
																		disabled={isSaving || !item}
																		onClick={() =>
																			updateDraft((current) => ({
																				...current,
																				[key]: current[key].map((entry, i) =>
																					i === idx ? "" : entry,
																				),
																			}))
																		}
																	>
																		<XIcon />
																	</InputGroupButton>
																	<InputGroupButton
																		size="icon-xs"
																		aria-label="Delete item"
																		disabled={isSaving}
																		onClick={() =>
																			updateDraft((current) => ({
																				...current,
																				[key]: current[key].filter(
																					(_, i) => i !== idx,
																				),
																			}))
																		}
																	>
																		<Trash2Icon />
																	</InputGroupButton>
																</InputGroupAddon>
															</InputGroup>
														))}
													</div>
												</ScrollArea>
											)}
										</Field>
									</TabsContent>
								);
							})}

							<TabsContent value="buzzwords" className="pt-2">
								<Field>
									<div className="flex items-center justify-between gap-2">
										<FieldLabel>Buzzwords</FieldLabel>
										<div className="flex items-center gap-1.5">
											<Button
												type="button"
												variant="outline"
												size="sm"
												disabled={isSaving || !lessonReport?.buzzwords?.length}
												onClick={() =>
													updateDraft((current) => ({
														...current,
														buzzwords:
															lessonReport?.buzzwords?.map((item) => ({
																...item,
															})) ?? [],
													}))
												}
											>
												<DownloadIcon />
												Lesson default
											</Button>
											<Button
												type="button"
												variant="outline"
												size="sm"
												disabled={isSaving}
												onClick={() =>
													updateDraft((current) => ({
														...current,
														buzzwords: [
															...current.buzzwords,
															{ word: "", weight: 5 },
														],
													}))
												}
											>
												<PlusIcon />
												Add
											</Button>
										</div>
									</div>
									{activeDraft.buzzwords.length === 0 ? (
										<FieldDescription>
											No buzzwords. Click Add, pull from lesson defaults, or
											skip.
										</FieldDescription>
									) : (
										<ScrollArea className="h-96 pr-3">
											<div className="flex flex-col gap-1.5">
												{activeDraft.buzzwords.map((item, idx) => (
													<div key={idx} className="flex items-center gap-2">
														<InputGroup>
															<InputGroupInput
																value={item.word}
																placeholder="Word or phrase"
																disabled={isSaving}
																onChange={(e) =>
																	updateDraft((current) => ({
																		...current,
																		buzzwords: current.buzzwords.map((bw, i) =>
																			i === idx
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
																	disabled={isSaving || !item.word}
																	onClick={() =>
																		updateDraft((current) => ({
																			...current,
																			buzzwords: current.buzzwords.map(
																				(bw, i) =>
																					i === idx ? { ...bw, word: "" } : bw,
																			),
																		}))
																	}
																>
																	<XIcon />
																</InputGroupButton>
																<InputGroupButton
																	size="icon-xs"
																	aria-label="Delete buzzword"
																	disabled={isSaving}
																	onClick={() =>
																		updateDraft((current) => ({
																			...current,
																			buzzwords: current.buzzwords.filter(
																				(_, i) => i !== idx,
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
															disabled={isSaving}
															onChange={(e) =>
																updateDraft((current) => ({
																	...current,
																	buzzwords: current.buzzwords.map((bw, i) =>
																		i === idx
																			? {
																					...bw,
																					weight: Number(e.target.value),
																				}
																			: bw,
																	),
																}))
															}
														/>
													</div>
												))}
											</div>
										</ScrollArea>
									)}
								</Field>
							</TabsContent>
						</Tabs>
					)}

					{validationErrors.length > 0 && (
						<FieldError
							errors={validationErrors.map((message) => ({ message }))}
						/>
					)}

					<AlertDialogFooter>
						<AlertDialogCancel size="sm" disabled={isSaving}>
							Cancel
						</AlertDialogCancel>
						{nextTab && activeDraft && (
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={isSaving}
								onClick={() => setActiveTab(nextTab.key)}
							>
								<SkipForwardIcon />
								Skip
							</Button>
						)}
						<Button
							size="sm"
							disabled={isPending || isError || !data || isSaving}
							onClick={handleSave}
						>
							{isSaving ? <Spinner /> : <SaveIcon />}
							Save
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</RenderWhenRole>
	);
}
