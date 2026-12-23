"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { formatLocaleLabel, type LocaleCode } from "utils";
import { LocaleMultiCombobox } from "@/components/custom/code-combobox";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { api } from "@/hooks/api";

export function ComplimentaryFields({
	value,
	onChange,
	excludeId,
	disabled,
}: {
	value: Partial<Record<LocaleCode, string>>;
	onChange: (next: Partial<Record<LocaleCode, string>>) => void;
	excludeId?: string;
	disabled?: boolean;
}) {
	const { data: courses = [] } = useQuery(api.core.course.list.queryOptions());
	const [selectedLocales, setSelectedLocales] = useState<LocaleCode[]>(
		() => Object.keys(value) as LocaleCode[],
	);

	const handleLocalesChange = (nextLocales: LocaleCode[]) => {
		setSelectedLocales(nextLocales);
		const nextSet = new Set(nextLocales);
		const next: Partial<Record<LocaleCode, string>> = {};
		for (const [code, courseId] of Object.entries(value)) {
			if (nextSet.has(code as LocaleCode) && courseId) {
				next[code as LocaleCode] = courseId;
			}
		}
		onChange(next);
	};

	const removeLocale = (code: LocaleCode) => {
		setSelectedLocales((prev) => prev.filter((item) => item !== code));
		const next = { ...value };
		delete next[code];
		onChange(next);
	};

	return (
		<FieldSet>
			<FieldLegend>Complimentary Courses</FieldLegend>
			<FieldDescription>
				Optional free course per language included with this purchase.
			</FieldDescription>
			<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
				<Field className="min-w-0">
					<LocaleMultiCombobox
						mode="button"
						value={selectedLocales}
						onValueChange={handleLocalesChange}
						disabled={disabled}
						className="w-full"
					/>
				</Field>
				{selectedLocales.map((code) => {
					const options = courses.filter(
						(course) => course.language === code && course.id !== excludeId,
					);
					return (
						<Field key={code} className="min-w-0">
							<FieldLabel htmlFor={`complimentary-${code}`}>
								{formatLocaleLabel(code)}
							</FieldLabel>
							<div className="flex items-center gap-2">
								<Select
									value={value[code] ?? ""}
									onValueChange={(val) => {
										const next = { ...value };
										if (val) next[code] = val;
										else delete next[code];
										onChange(next);
									}}
									disabled={disabled}
								>
									<SelectTrigger
										id={`complimentary-${code}`}
										className="w-full min-w-0 flex-1"
									>
										<SelectValue
											placeholder="None"
											children={(courseId: string) => (
												<span>
													{options.find((course) => course.id === courseId)
														?.name ?? "None"}
												</span>
											)}
										/>
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											<SelectItem value="">None</SelectItem>
											{options.map((course) => (
												<SelectItem key={course.id} value={course.id}>
													{course.name}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
								<Button
									type="button"
									variant="destructive"
									size="icon"
									aria-label={`Remove ${code}`}
									onClick={() => removeLocale(code)}
									disabled={disabled}
								>
									<Trash2Icon />
								</Button>
							</div>
						</Field>
					);
				})}
			</div>
		</FieldSet>
	);
}
