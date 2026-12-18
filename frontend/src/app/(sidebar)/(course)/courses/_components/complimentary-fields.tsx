"use client";

import { useQuery } from "@tanstack/react-query";
import { type LanguageCodes, Languages } from "utils";
import {
	Field,
	FieldDescription,
	FieldGroup,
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

const languageEntries = Object.entries(Languages) as [LanguageCodes, string][];

export function ComplimentaryFields({
	value,
	onChange,
	excludeId,
	disabled,
}: {
	value: Partial<Record<LanguageCodes, string>>;
	onChange: (next: Partial<Record<LanguageCodes, string>>) => void;
	excludeId?: string;
	disabled?: boolean;
}) {
	const { data: courses = [] } = useQuery(api.core.course.list.queryOptions());

	return (
		<FieldSet>
			<FieldLegend>Complimentary Courses</FieldLegend>
			<FieldDescription>
				Optional free course per language included with this purchase.
			</FieldDescription>
			<FieldGroup>
				{languageEntries.map(([code, label]) => {
					const options = courses.filter(
						(course) => course.language === code && course.id !== excludeId,
					);
					return (
						<Field key={code}>
							<FieldLabel htmlFor={`complimentary-${code}`}>{label}</FieldLabel>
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
									className="w-full min-w-[200px]"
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
						</Field>
					);
				})}
			</FieldGroup>
		</FieldSet>
	);
}
