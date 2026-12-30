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
import {
	ParticipationFields,
	VoiceBalanceFields,
} from "./edit-summary-metrics";

const SUMMARY_TABS = [
	{ key: "voiceBalance" as const, label: "Voice Balance" },
	{ key: "participation" as const, label: "Participation" },
	...lessonReportFields,
	{ key: "buzzwords" as const, label: "Buzzwords" },
];

const toNumber = (value: string) =>
	value.trim() === "" ? Number.NaN : Number(value);

const toItems = (items?: string[] | null) =>
	(items ?? []).map((text) => ({ id: crypto.randomUUID(), text }));

const toDraft = (summary: MeetingSummary) => ({
	voiceBalance: {
		teacherPercentage: String(summary.voiceBalance.teacherPercentage),
		studentPercentage: String(summary.voiceBalance.studentPercentage),
	},
	participation: {
		teacherQuestionCount: String(summary.participation.teacherQuestionCount),
		studentMeaningfulAnswerCount: String(
			summary.participation.studentMeaningfulAnswerCount,
		),
	},
	topicsCovered: toItems(summary.topicsCovered),
	highlights: toItems(summary.highlights),
	learningOutcomes: toItems(summary.learningOutcomes),
	activitiesDone: toItems(summary.activitiesDone),
	homework: toItems(summary.homework),
	buzzwords: summary.buzzwords.map((item) => ({
		id: crypto.randomUUID(),
		...item,
	})),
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
			voiceBalance: {
				teacherPercentage: toNumber(activeDraft.voiceBalance.teacherPercentage),
				studentPercentage: toNumber(activeDraft.voiceBalance.studentPercentage),
			},
			participation: {
				teacherQuestionCount: toNumber(
					activeDraft.participation.teacherQuestionCount,
				),
				studentMeaningfulAnswerCount: toNumber(
					activeDraft.participation.studentMeaningfulAnswerCount,
				),
			},
			topicsCovered: activeDraft.topicsCovered
				.map((item) => item.text.trim())
				.filter(Boolean),
			highlights: activeDraft.highlights
				.map((item) => item.text.trim())
				.filter(Boolean),
			learningOutcomes: activeDraft.learningOutcomes
				.map((item) => item.text.trim())
				.filter(Boolean),
			activitiesDone: activeDraft.activitiesDone
				.map((item) => item.text.trim())
				.filter(Boolean),
			homework: activeDraft.homework
				.map((item) => item.text.trim())
				.filter(Boolean),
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

		if (
			result.data.participation.studentMeaningfulAnswerCount >
			result.data.participation.teacherQuestionCount
		) {
			setValidationErrors([
				"participation.studentMeaningfulAnswerCount: Student meaningful answer count cannot exceed teacher question count",
			]);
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
							<TabsList className="w-full flex-wrap justify-start gap-1 group-data-horizontal/tabs:h-auto">
								{SUMMARY_TABS.map(({ key, label }) => (
									<TabsTrigger
										key={key}
										value={key}
										className="h-7 flex-none px-2.5"
									>
										{label}
									</TabsTrigger>
								))}
							</TabsList>

							<TabsContent value="voiceBalance" className="pt-2">
								<VoiceBalanceFields
									value={activeDraft.voiceBalance}
									disabled={isSaving}
									onChange={(voiceBalance) =>
										updateDraft((current) => ({
											...current,
											voiceBalance,
										}))
									}
								/>
							</TabsContent>

							<TabsContent value="participation" className="pt-2">
								<ParticipationFields
									value={activeDraft.participation}
									disabled={isSaving}
									onChange={(participation) =>
										updateDraft((current) => ({
											...current,
											participation,
										}))
									}
								/>
							</TabsContent>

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
																[key]: toItems(lessonValues),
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
																[key]: [
																	...current[key],
																	{ id: crypto.randomUUID(), text: "" },
																],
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
													<Sortable
														value={activeDraft[key]}
														onValueChange={(next) =>
															updateDraft((current) => ({
																...current,
																[key]: next,
															}))
														}
														getItemValue={(item) => item.id}
														strategy="vertical"
														className="flex flex-col gap-1.5"
													>
														{activeDraft[key].map((item) => (
															<SortableItem
																key={item.id}
																value={item.id}
																disabled={isSaving}
															>
																<InputGroup>
																	<InputGroupAddon align="inline-start">
																		<SortableItemHandle asChild>
																			<InputGroupButton
																				size="icon-xs"
																				aria-label="Drag to reorder"
																				disabled={isSaving}
																			>
																				<GripIcon />
																			</InputGroupButton>
																		</SortableItemHandle>
																	</InputGroupAddon>
																	<InputGroupInput
																		value={item.text}
																		placeholder={`Enter ${label.toLowerCase()} item`}
																		disabled={isSaving}
																		onChange={(e) =>
																			updateDraft((current) => ({
																				...current,
																				[key]: current[key].map((entry) =>
																					entry.id === item.id
																						? { ...entry, text: e.target.value }
																						: entry,
																				),
																			}))
																		}
																	/>
																	<InputGroupAddon align="inline-end">
																		<InputGroupButton
																			size="icon-xs"
																			aria-label="Clear item"
																			disabled={isSaving || !item.text}
																			onClick={() =>
																				updateDraft((current) => ({
																					...current,
																					[key]: current[key].map((entry) =>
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
																			disabled={isSaving}
																			onClick={() =>
																				updateDraft((current) => ({
																					...current,
																					[key]: current[key].filter(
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
																id: crypto.randomUUID(),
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
															{ id: crypto.randomUUID(), word: "", weight: 5 },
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
											<Sortable
												value={activeDraft.buzzwords}
												onValueChange={(next) =>
													updateDraft((current) => ({
														...current,
														buzzwords: next,
													}))
												}
												getItemValue={(item) => item.id}
												strategy="vertical"
												className="flex flex-col gap-1.5"
											>
												{activeDraft.buzzwords.map((item) => (
													<SortableItem
														key={item.id}
														value={item.id}
														disabled={isSaving}
													>
														<div className="flex items-center gap-2">
															<InputGroup>
																<InputGroupAddon align="inline-start">
																	<SortableItemHandle asChild>
																		<InputGroupButton
																			size="icon-xs"
																			aria-label="Drag to reorder"
																			disabled={isSaving}
																		>
																			<GripIcon />
																		</InputGroupButton>
																	</SortableItemHandle>
																</InputGroupAddon>
																<InputGroupInput
																	value={item.word}
																	placeholder="Word or phrase"
																	disabled={isSaving}
																	onChange={(e) =>
																		updateDraft((current) => ({
																			...current,
																			buzzwords: current.buzzwords.map((bw) =>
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
																		disabled={isSaving || !item.word}
																		onClick={() =>
																			updateDraft((current) => ({
																				...current,
																				buzzwords: current.buzzwords.map(
																					(bw) =>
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
																		disabled={isSaving}
																		onClick={() =>
																			updateDraft((current) => ({
																				...current,
																				buzzwords: current.buzzwords.filter(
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
																disabled={isSaving}
																onChange={(e) =>
																	updateDraft((current) => ({
																		...current,
																		buzzwords: current.buzzwords.map((bw) =>
																			bw.id === item.id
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
													</SortableItem>
												))}
											</Sortable>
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
