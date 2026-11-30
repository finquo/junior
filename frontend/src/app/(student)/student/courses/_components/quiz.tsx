import type { QuizQuestion } from "@/components/custom/quiz";
import {
	Questionnaire,
	QuestionnaireActions,
	QuestionnaireChoice,
	QuestionnaireChoices,
	QuestionnaireError,
	QuestionnaireInput,
	QuestionnaireItem,
	QuestionnaireNext,
	QuestionnairePrevious,
	QuestionnaireProgress,
	QuestionnaireSubmit,
	QuestionnaireTitle,
} from "@/components/ui/questionnaire";
import type { API_Params } from "@/lib/api";

type QuizAnswer = API_Params["core"]["module"]["quizSubmit"]["answers"][number];

export function QuizAnswerForm({
	questions,
	onSubmit,
	isSubmitting = false,
}: {
	questions: QuizQuestion[];
	onSubmit: (answers: QuizAnswer[]) => Promise<unknown> | void;
	isSubmitting?: boolean;
}) {
	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const formData = new FormData(event.currentTarget);
		const answers = questions.map((question) => ({
			questionId: question.id,
			anwser:
				question.type === "choices"
					? formData.getAll(question.id).map(String)
					: String(formData.get(question.id) ?? ""),
		}));

		void Promise.resolve(onSubmit(answers)).catch(() => undefined);
	};

	return (
		<Questionnaire
			items={questions.map((question) => ({ name: question.id }))}
			onSubmit={handleSubmit}
		>
			<QuestionnaireProgress />
			{questions.map((question) => {
				const choices =
					question.type === "choices"
						? question.choices
						: question.type === "options"
							? question.options
							: [];
				const isText = question.type === "text";

				return (
					<QuestionnaireItem
						key={question.id}
						name={question.id}
						multiple={question.type === "choices"}
					>
						<QuestionnaireTitle>{question.question}</QuestionnaireTitle>
						<QuestionnaireChoices>
							{choices.map((choice) => (
								<QuestionnaireChoice key={choice} value={choice}>
									{choice}
								</QuestionnaireChoice>
							))}
							{isText && (
								<QuestionnaireInput
									placeholder="Type your anwser"
									aria-label={question.question}
								/>
							)}
						</QuestionnaireChoices>
						<QuestionnaireError />
					</QuestionnaireItem>
				);
			})}
			<QuestionnaireActions>
				<QuestionnairePrevious />
				<QuestionnaireNext />
				<QuestionnaireSubmit disabled={isSubmitting} />
			</QuestionnaireActions>
		</Questionnaire>
	);
}
