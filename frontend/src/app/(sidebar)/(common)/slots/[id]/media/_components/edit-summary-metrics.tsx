"use client";

import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const otherPercentage = (raw: string, fallback: string) => {
	if (raw.trim() === "") return fallback;
	const value = Number(raw);
	if (!Number.isFinite(value)) return fallback;
	const clamped = Math.min(100, Math.max(0, value));
	return String(Math.round((100 - clamped) * 100) / 100);
};

export function VoiceBalanceFields({
	value,
	disabled,
	onChange,
}: {
	value: {
		teacherPercentage: string;
		studentPercentage: string;
	};
	disabled: boolean;
	onChange: (next: {
		teacherPercentage: string;
		studentPercentage: string;
	}) => void;
}) {
	const teacher = Number(value.teacherPercentage);
	const student = Number(value.studentPercentage);
	const hasValidNumbers =
		value.teacherPercentage.trim() !== "" &&
		value.studentPercentage.trim() !== "" &&
		Number.isFinite(teacher) &&
		Number.isFinite(student);
	const totalText = hasValidNumbers
		? `Total: ${Math.round((teacher + student) * 100) / 100}%`
		: "Enter percentages between 0 and 100.";

	return (
		<FieldGroup>
			<FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<Field>
					<FieldLabel htmlFor="summary-teacher-percentage">
						Teacher percentage (%)
					</FieldLabel>
					<Input
						id="summary-teacher-percentage"
						type="number"
						min={0}
						max={100}
						step="any"
						disabled={disabled}
						value={value.teacherPercentage}
						onChange={(e) => {
							const teacherPercentage = e.target.value;
							onChange({
								teacherPercentage,
								studentPercentage: otherPercentage(
									teacherPercentage,
									value.studentPercentage,
								),
							});
						}}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="summary-student-percentage">
						Student percentage (%)
					</FieldLabel>
					<Input
						id="summary-student-percentage"
						type="number"
						min={0}
						max={100}
						step="any"
						disabled={disabled}
						value={value.studentPercentage}
						onChange={(e) => {
							const studentPercentage = e.target.value;
							onChange({
								teacherPercentage: otherPercentage(
									studentPercentage,
									value.teacherPercentage,
								),
								studentPercentage,
							});
						}}
					/>
				</Field>
			</FieldGroup>
			<FieldDescription>{totalText}</FieldDescription>
		</FieldGroup>
	);
}

export function ParticipationFields({
	value,
	disabled,
	onChange,
}: {
	value: {
		teacherQuestionCount: string;
		studentMeaningfulAnswerCount: string;
	};
	disabled: boolean;
	onChange: (next: {
		teacherQuestionCount: string;
		studentMeaningfulAnswerCount: string;
	}) => void;
}) {
	const questions = Number(value.teacherQuestionCount);
	const answers = Number(value.studentMeaningfulAnswerCount);
	const hasQuestions =
		value.teacherQuestionCount.trim() !== "" && Number.isFinite(questions);
	const exceedsQuestions =
		hasQuestions &&
		value.studentMeaningfulAnswerCount.trim() !== "" &&
		Number.isFinite(answers) &&
		answers > questions;
	const maxAnswers = hasQuestions ? Math.max(0, questions) : undefined;
	const answerHint = hasQuestions
		? `At most ${Math.max(0, questions)} (teacher question count).`
		: "Must not exceed teacher question count.";

	return (
		<FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<Field>
				<FieldLabel htmlFor="summary-teacher-questions">
					Teacher question count
				</FieldLabel>
				<Input
					id="summary-teacher-questions"
					type="number"
					min={0}
					step={1}
					disabled={disabled}
					value={value.teacherQuestionCount}
					onChange={(e) =>
						onChange({ ...value, teacherQuestionCount: e.target.value })
					}
				/>
			</Field>
			<Field data-invalid={exceedsQuestions}>
				<FieldLabel htmlFor="summary-student-answers">
					Student meaningful answer count
				</FieldLabel>
				<Input
					id="summary-student-answers"
					type="number"
					min={0}
					max={maxAnswers}
					step={1}
					aria-invalid={exceedsQuestions}
					disabled={disabled}
					value={value.studentMeaningfulAnswerCount}
					onChange={(e) =>
						onChange({
							...value,
							studentMeaningfulAnswerCount: e.target.value,
						})
					}
				/>
				<FieldDescription>{answerHint}</FieldDescription>
				{exceedsQuestions && (
					<FieldError
						errors={[
							{
								message:
									"Student answers cannot exceed teacher question count.",
							},
						]}
					/>
				)}
			</Field>
		</FieldGroup>
	);
}
