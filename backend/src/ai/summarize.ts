import { generateObject, generateText, type LanguageModel } from "ai";
import { type MeetingSummary, meetingSummarySchema } from "@/config/summary";
import { openrouter } from "./index";

export type LessonContext = {
	lessonName: string;
	lessonDescription?: string | null;
	programName?: string | null;
	studentName?: string | null;
	teacherName?: string | null;
	quizQuestions?: string[];
};

const formatLesson = (lesson?: LessonContext) => {
	if (!lesson) return "";

	const lines = [
		`Program: ${lesson.programName ?? "Unknown"}`,
		`Lesson: ${lesson.lessonName}`,
		lesson.lessonDescription ? `Description: ${lesson.lessonDescription}` : "",
		lesson.quizQuestions?.length
			? `Lesson quiz questions:\n${lesson.quizQuestions.map((question, index) => `${index + 1}. ${question}`).join("\n")}`
			: "",
	].filter(Boolean);

	return `LESSON DATA (the official lesson this session was scheduled for; use it to resolve names, spellings and terminology that the transcription got wrong, to name activities and topics consistently with the lesson, and to judge what was relevant. It is NOT evidence that something happened: still only report what the transcript supports):\n${lines.join("\n")}\n\n`;
};

export async function summarizeTranscript(
	transcript: string,
	previousSummary?: MeetingSummary | null,
	lesson?: LessonContext,
) {
	const previous = previousSummary
		? `PREVIOUS SESSION SUMMARY (for continuity only, do not copy its wording or invent carry-overs from it):\n${JSON.stringify(previousSummary)}\n\n`
		: "";

	const { text } = await generateText({
		model: openrouter("google/gemini-3.8-flash") as LanguageModel,
		temperature: 0.7,
		maxOutputTokens: 3000,
		instructions: [
			{
				role: "system",
				content: `You are an expert educational meeting analyst.

Analyze this transcript from a 1-to-1 video meeting between a teacher and a student.
The transcript may contain speaker labels, timestamps, transcription errors, and mixed languages.

Produce a factual, structured summary.

Rules:
- Do not invent topics, questions, activities, or events absent from the transcript.
- If speaker labels are missing or unreliable, infer them cautiously from context.
- Empty arrays are acceptable when the transcript supports nothing for a field.
- When LESSON DATA is given, use the program and lesson names and the lesson's terminology instead of mis-transcribed variants. Use the lesson quiz questions only to recognise and name quiz activities that actually occur in the transcript.

Include these points in summary
- Persentage of teacher and student talking in the entire session out of total 100. Use timestamps when available; otherwise estimate from dialogue volume.
- No of questions asked by the teacher (only about the session, not personal).
- No of meaning full anwsers by the students. Do not count yes/no/ok/hmm replies.
- Topics Covered: topic names only, in the order they were discussed. Keep each short.
- Highlights: specific sentences describing the notable moments of the session.
- Buzzwords: get at least 10 key terms from the session (single words or short phrases, no duplicates), each with a weight from 1 (minor) to 10 (central). Include supporting terms from the lesson data that were actually discussed.
- Learning Outcomes: concrete points the student learned in this session.
- Activities Done: activities actually carried out during the session.
- Homework: actionable tasks the student should do at home or in daily life before the next session. Only include tasks that were set or clearly implied in the transcript.
- Do not miss any take-away activity or homework, scan the whole transcript, including the closing minutes and any wrap-up, and list every task the teacher assigned, even if it was mentioned briefly or only once.

Respond in pure text, not json, not tool calling.
`,
			},
		],
		messages: [
			{
				role: "user",
				content: `${formatLesson(lesson)}${previous}TRANSCRIPT:\n${transcript}`,
			},
		],
	});

	const { object } = await generateObject({
		model: openrouter("google/gemini-3.8-flash") as LanguageModel,
		temperature: 0.3,
		maxOutputTokens: 3000,
		schema: meetingSummarySchema,
		prompt: `SUMMARY:\n${text}`,
		instructions: `Your purpose is to convert the summary to JSON output

- voiceBalance: teacherPercentage and studentPercentage must total 100. Use timestamps when available; otherwise estimate from dialogue volume.
- participation.teacherQuestionCount: count questions asked by the teacher.
- participation.studentMeaningfulAnswerCount: count student answers that contain substance (at most teacherQuestionCount). Do not count yes/no/ok/hmm replies.
- topicsCovered: topic names only, in the order they were discussed. Keep each short.
- highlights: specific sentences describing the notable moments of the session.
- buzzwords: at least 10 key terms from the session (single words or short phrases, no duplicates), each with a weight from 1 (minor) to 10 (central). Include supporting terms from the lesson data that were actually discussed.
- learningOutcomes: concrete points the student learned in this session.
- activitiesDone: activities actually carried out during the session.
- homework: actionable tasks the student should do at home or in daily life before the next session. Only include tasks that were set or clearly implied in the transcript. Do not miss any take-away activity or homework: scan the whole transcript, including the closing minutes and any wrap-up, and list every task the teacher assigned, even if it was mentioned briefly or only once.`,
	});

	return object;
}
