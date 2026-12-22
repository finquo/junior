import type { Quiz } from "@/config/quiz";
import { schema } from "@/db";
import { db } from "@/services";

const id = "demo";

const quiz: Quiz[] = [
	{
		id: crypto.randomUUID(),
		question: "Which of these is a prime number?",
		type: "options",
		options: ["4", "6", "7", "9"],
		anwser: "7",
	},
	{
		id: crypto.randomUUID(),
		question: "Select all even numbers.",
		type: "choices",
		choices: ["2", "3", "4", "5"],
		anwser: ["2", "4"],
	},
	{
		id: crypto.randomUUID(),
		question: "What is the capital of India?",
		type: "text",
		anwser: "New Delhi",
	},
];

await db
	.insert(schema.program)
	.values({
		id,
		name: "demo",
		lessons: [id],
	})
	.onConflictDoNothing();

await db
	.insert(schema.lesson)
	.values({
		id,
		name: "demo",
		language: "en-IN",
		program: id,
		quiz,
	})
	.onConflictDoNothing();

console.log("demo program and lesson ensured");

process.exit(0);
