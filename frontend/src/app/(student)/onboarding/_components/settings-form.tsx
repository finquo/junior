"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { SelectStudentSchema } from "backend/db";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Checkbox } from "design/ui/checkbox";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "design/ui/field";
import { Switch } from "design/ui/switch";
import { toast } from "design/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "design/ui/toggle-group";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { type LanguageCodes, Languages } from "utils";
import type { z } from "zod";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { useLowData } from "../../_components/low-data";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const settingsSchema = SelectStudentSchema.pick({ languages: true });

type SettingsValues = z.infer<typeof settingsSchema>;

/**
 * Step 3. Languages save to the student on submit; the theme is applied
 * immediately through next-themes and is not part of the form.
 */
export function SettingsForm({
	id,
	student,
	onDone,
}: {
	id: string;
	student: StudentData;
	onDone: () => void;
}) {
	const { theme, setTheme } = useTheme();
	const themeValue = theme ? [theme] : [];
	const { lowData, setLowData } = useLowData();

	const { mutateAsync, isPending } = useMutation(
		api.student.update.mutationOptions({
			mutationKey: ["onboarding", "settings"],
			onSuccess: () => {
				refetchAPIs([
					api.student.get.queryKey(),
					api.core.self.student.queryKey(),
				]);
				onDone();
			},
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't save that",
					type: "error",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			languages: student.languages,
		} as SettingsValues,
		validators: {
			onSubmit: settingsSchema as GetFormZod<typeof settingsSchema>,
		},
		onSubmit: async ({ value }) => {
			await mutateAsync(value);
		},
	});

	return (
		<form
			id={id}
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Make it yours</CardTitle>
					<CardDescription>
						Pick the languages you speak and how the app looks.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<FieldSet>
							<FieldLegend>Languages</FieldLegend>
							<FieldGroup data-slot="checkbox-group">
								{Object.entries(Languages).map(([code, label]) => (
									<form.Field
										key={code}
										name="languages"
										children={(field) => (
											<Field orientation="horizontal">
												<Checkbox
													id={`lang-${code}`}
													checked={field.state.value.includes(
														code as LanguageCodes,
													)}
													disabled={isPending}
													onCheckedChange={(isChecked) =>
														field.handleChange(
															isChecked
																? [...field.state.value, code as LanguageCodes]
																: field.state.value.filter((c) => c !== code),
														)
													}
												/>
												<FieldLabel htmlFor={`lang-${code}`}>
													{label}
												</FieldLabel>
											</Field>
										)}
									/>
								))}
							</FieldGroup>
						</FieldSet>

						<Field>
							<FieldLabel>Theme</FieldLabel>
							<ToggleGroup
								value={themeValue}
								onValueChange={(value) => value[0] && setTheme(value[0])}
							>
								<ToggleGroupItem value="light">
									<SunIcon />
									Light
								</ToggleGroupItem>
								<ToggleGroupItem value="dark">
									<MoonIcon />
									Dark
								</ToggleGroupItem>
								<ToggleGroupItem value="system">
									<MonitorIcon />
									System
								</ToggleGroupItem>
							</ToggleGroup>
							<FieldDescription>
								Saved on this device right away.
							</FieldDescription>
						</Field>

						<Field orientation="horizontal">
							<Switch
								id="onboarding-low-data"
								checked={lowData}
								onCheckedChange={setLowData}
							/>
							<FieldContent>
								<FieldLabel htmlFor="onboarding-low-data">
									Low Data Use
								</FieldLabel>
								<FieldDescription>
									Play videos at the lowest quality to save data. Saved on this
									device.
								</FieldDescription>
							</FieldContent>
						</Field>
					</FieldGroup>
				</CardContent>
			</Card>
		</form>
	);
}
