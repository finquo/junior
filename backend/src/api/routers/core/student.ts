import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { CurrencyZod, getCountryCurrency, resolveDefaultAmount } from "utils";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { generateDefaultPassword } from "@/auth/config";
import { sendWelcomeAccountEmail } from "@/chat/email";
import { notifyStudentReport } from "@/chat/notify";
import { getUtcDay } from "@/config/gamification";
import { noteZod } from "@/config/profile";
import { schema } from "@/db";
import {
	InsertStudentSchema,
	InsertUserSchema,
	SelectStudentSchema,
	UpdateStudentSchema,
} from "@/db/zod";
import { auth, db } from "@/services";
import { appOrigin } from "@/utils/app-url";
import { MapRole } from "@/utils/role";
import { orderLessons } from "./program";

async function getMergedAttendedLessons(
	studentId: string,
	attendedLessons?: string[] | null,
) {
	const attendedSlots = await getAPI(
		"db-core-student-attended-slots",
		db
			.select({ lessonId: schema.slot.lessonId })
			.from(schema.slot)
			.where(
				and(
					eq(schema.slot.studentId, studentId),
					eq(schema.slot.status, "attended"),
				),
			),
		[],
	);

	return [
		...new Set([
			...(attendedLessons ?? []),
			...attendedSlots.map((slot) => slot.lessonId),
		]),
	];
}

export const studentRouter = {
	list: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async ({ context }) => {
		return await getAPI(
			"db-core-list-students-query",
			db.query.student.findMany({
				where: MapRole(context.role, {
					admin: {},
					qa_auditor: {},
					financier: {},
					enrollment_advisor: {},
					scheduler: {
						supervisorId: context.user.id,
					},
					teacher: {
						mentorId: context.user.id,
					},
				}),
				orderBy: { createdAt: "desc" },
				with: {
					user: true,
					courses: {
						columns: { courseId: true },
						with: {
							courseInfo: { columns: { name: true, language: true } },
						},
					},
				},
			}),
			[],
		);
	}),
	listEnrolled: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	])
		.input(z.object({ courseId: z.string().optional() }).optional())
		.handler(async ({ input, context }) => {
			return await getAPI(
				"db-core-list-enrolled-students-query",
				db.query.student.findMany({
					where: {
						...MapRole(context.role, {
							admin: {},
							qa_auditor: {},
							financier: {},
							enrollment_advisor: {},
							scheduler: {
								supervisorId: context.user.id,
							},
							teacher: {
								mentorId: context.user.id,
							},
						}),
						courses: input?.courseId ? { courseId: input.courseId } : true,
					},
					orderBy: { createdAt: "desc" },
					with: {
						user: true,
						courses: {
							columns: { courseId: true },
							with: {
								courseInfo: { columns: { name: true, language: true } },
							},
						},
					},
				}),
				[],
			);
		}),
	get: getRolesProcedure([
		"admin",
		"teacher",
		"scheduler",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input, context }) => {
			return await tryAPI(
				"db-core-get-student",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: {
							id: input.id,
						},
						qa_auditor: {
							id: input.id,
						},
						financier: {
							id: input.id,
						},
						enrollment_advisor: {
							id: input.id,
						},
						teacher: {
							id: input.id,
							mentorId: context.user.id,
						},
						scheduler: {
							id: input.id,
							supervisorId: context.user.id,
						},
					}),
					with: {
						user: true,
						programInfo: true,
					},
				}),
			);
		}),
	analytics: getRolesProcedure([
		"admin",
		"teacher",
		"scheduler",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input, context }) => {
			const student = await tryAPI(
				"db-core-student-analytics-student",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: { id: input.id },
						qa_auditor: { id: input.id },
						financier: { id: input.id },
						enrollment_advisor: { id: input.id },
						teacher: { id: input.id, mentorId: context.user.id },
						scheduler: { id: input.id, supervisorId: context.user.id },
					}),
					columns: { points: true, streak: true, lastActivity: true },
				}),
			);
			if (!student) return null;

			const from = new Date();
			from.setUTCDate(from.getUTCDate() - 90);

			const [activity, pointRows] = await Promise.all([
				getAPI(
					"db-core-student-analytics-activity",
					db
						.select()
						.from(schema.studentDailyActivity)
						.where(
							and(
								eq(schema.studentDailyActivity.studentId, input.id),
								gte(schema.studentDailyActivity.day, getUtcDay(from)),
							),
						)
						.orderBy(asc(schema.studentDailyActivity.day)),
					[],
				),
				getAPI(
					"db-core-student-analytics-points",
					db
						.select({
							type: schema.studentPoints.type,
							point: schema.studentPoints.point,
						})
						.from(schema.studentPoints)
						.where(eq(schema.studentPoints.studentId, input.id)),
					[],
				),
			]);

			const totals: Record<string, number> = {};
			for (const row of pointRows) {
				const baseType = row.type.split(":")[0] ?? row.type;
				totals[baseType] = (totals[baseType] ?? 0) + row.point;
			}

			return {
				points: student.points,
				streak: student.streak,
				lastActivity: student.lastActivity,
				activity,
				pointsBreakdown: Object.entries(totals).map(([type, points]) => ({
					type,
					points,
				})),
			};
		}),
	search: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				query: z.string().min(3, { message: "Type at least 3 letters" }),
			}),
		)
		.handler(async ({ input: { query }, context }) => {
			return await getAPI(
				"db-core-search-students-query",
				db
					.select()
					.from(schema.student)
					.innerJoin(schema.user, eq(schema.student.id, schema.user.id))
					.where(
						and(
							MapRole(context.role, {
								admin: undefined,
								scheduler: eq(schema.student.supervisorId, context.user.id),
								teacher: eq(schema.student.mentorId, context.user.id),
							}),
							query ? sql`${schema.user.name} % ${query}` : undefined,
						),
					)
					.orderBy(
						query
							? sql`similarity(${schema.user.name}, ${query}) DESC`
							: desc(schema.student.createdAt),
					),
				[],
			);
		}),
	getAttendedLessons: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input, context }) => {
			const data = await tryAPI(
				"db-core-get-student-attended-lessons",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: {
							id: input.id,
						},
						teacher: {
							id: input.id,
							mentorId: context.user.id,
						},
						scheduler: {
							id: input.id,
							supervisorId: context.user.id,
						},
					}),
					columns: {
						attendedLessons: true,
					},
				}),
			);

			if (!data) return [];

			return await getMergedAttendedLessons(input.id, data.attendedLessons);
		}),
	getSlots: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input, context }) => {
			const student = await tryAPI(
				"db-core-get-student-slots-student",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: { id: input.id },
						teacher: { id: input.id, mentorId: context.user.id },
						scheduler: { id: input.id, supervisorId: context.user.id },
					}),
					columns: { id: true },
				}),
			);

			if (!student) return [];

			return await getAPI(
				"db-core-get-student-slots",
				db
					.select()
					.from(schema.slot)
					.where(eq(schema.slot.studentId, input.id)),
				[],
			);
		}),
	getCurriculum: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input, context }) => {
			const student = await tryAPI(
				"db-core-get-student-curriculum",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: {
							id: input.id,
						},
						teacher: {
							id: input.id,
							mentorId: context.user.id,
						},
						scheduler: {
							id: input.id,
							supervisorId: context.user.id,
						},
					}),
					columns: {
						program: true,
						attendedLessons: true,
					},
				}),
			);

			const attendedLessons = student
				? await getMergedAttendedLessons(input.id, student.attendedLessons)
				: [];

			if (!student?.program) {
				return { program: null, lessons: [], attendedLessons };
			}

			const program = await tryAPI(
				"db-core-get-student-program",
				db.query.program.findFirst({
					where: { id: student.program },
				}),
			);

			const lessons = await getAPI(
				"db-core-get-student-program-lessons",
				db.query.lesson.findMany({
					where: { program: student.program },
					orderBy: { createdAt: "desc" },
				}),
				[],
			);

			const position = new Map(
				(program?.lessons ?? []).map((id, index) => [id, index]),
			);

			return {
				program: student.program,
				lessons: [...lessons].sort(
					(a, b) =>
						(position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
						(position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
				),
				attendedLessons,
			};
		}),
	lessons: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input, context }) => {
			const student = await tryAPI(
				"db-core-get-student-lessons",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: {
							id: input.id,
						},
						teacher: {
							id: input.id,
							mentorId: context.user.id,
						},
						scheduler: {
							id: input.id,
							supervisorId: context.user.id,
						},
					}),
					columns: {
						program: true,
						attendedLessons: true,
					},
				}),
			);

			const attendedLessons = student
				? await getMergedAttendedLessons(input.id, student.attendedLessons)
				: [];

			if (!student?.program) {
				return {
					programInfo: null,
					lessons: [],
					attendedLessons,
					unattendedLessons: [],
				};
			}

			const program = await tryAPI(
				"db-core-get-student-lessons-program",
				db.query.program.findFirst({
					where: { id: student.program },
				}),
			);

			const lessons = await getAPI(
				"db-core-get-student-lessons-query",
				db.query.lesson.findMany({
					where: { program: student.program },
					orderBy: { createdAt: "desc" },
				}),
				[],
			);

			const ordered = orderLessons(lessons, program?.lessons ?? []);

			return {
				programInfo: program ?? null,
				lessons: ordered,
				attendedLessons,
				unattendedLessons: ordered.filter(
					(lesson) => !attendedLessons.includes(lesson.id),
				),
			};
		}),
	update: getRolesProcedure(["admin", "scheduler", "financier"])
		.input(
			UpdateStudentSchema.omit({
				createdAt: true,
				updatedAt: true,
			}).required({
				id: true,
			}),
		)
		.handler(async ({ input, context }) => {
			const { id, ...data } = input;

			return await tryAPI(
				"db-core-update-student",
				db
					.update(schema.student)
					.set(
						MapRole(context.role, {
							admin: data,
							scheduler: data,
							financier: {
								amount: data.amount,
								remaining: data.remaining,
								paid: data.paid,
							},
						}),
					)
					.where(
						MapRole(context.role, {
							admin: eq(schema.student.id, id),
							financier: eq(schema.student.id, id),
							scheduler: and(
								eq(schema.student.id, id),
								eq(schema.student.supervisorId, context.user.id),
							),
						}),
					)
					.returning(),
			);
		}),
	updateAttendedLessons: getRolesProcedure(["admin", "scheduler"])
		.input(
			SelectStudentSchema.pick({
				id: true,
				attendedLessons: true,
			}),
		)
		.handler(async ({ input, context }) => {
			return await tryAPI(
				"db-core-update-student-attended-lessons",
				db
					.update(schema.student)
					.set({
						attendedLessons: input.attendedLessons,
					})
					.where(
						MapRole(context.role, {
							admin: eq(schema.student.id, input.id),
							scheduler: and(
								eq(schema.student.id, input.id),
								eq(schema.student.supervisorId, context.user.id),
							),
						}),
					)
					.returning(),
			);
		}),
	assignProgram: getRolesProcedure(["admin"])
		.input(
			SelectStudentSchema.pick({ id: true }).extend({
				program: z.string(),
				startAt: z.date().nullable().optional(),
				amount: z.number().int().min(0).optional(),
				remaining: z.number().int().min(0).optional(),
			}),
		)
		.handler(async ({ input }) => {
			const student = await tryAPI(
				"db-core-assign-program-get-student",
				db.query.student.findFirst({
					where: { id: input.id },
					columns: {
						id: true,
						currency: true,
						country: true,
					},
				}),
			);

			if (!student) throw getError("NOT_FOUND", "Student not found");

			const program = await tryAPI(
				"db-core-assign-program-get-program",
				db.query.program.findFirst({
					where: { id: input.program },
				}),
			);

			if (!program) throw getError("NOT_FOUND", "Program not found");

			const studentCurrency =
				student.currency ??
				(student.country ? getCountryCurrency(student.country) : undefined);
			const amount =
				input.amount ?? resolveDefaultAmount(program.price, studentCurrency);
			const remaining = input.remaining ?? amount;

			return await tryAPI(
				"db-core-assign-program-update-student",
				db
					.update(schema.student)
					.set({
						program: input.program,
						startAt: input.startAt,
						amount,
						remaining,
						paid: remaining <= 0,
					})
					.where(eq(schema.student.id, input.id))
					.returning(),
			);
		}),
	sendReport: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input, context }) => {
			const student = await tryAPI(
				"db-core-send-report-student",
				db.query.student.findFirst({
					where: MapRole(context.role, {
						admin: { id: input.id },
						scheduler: { id: input.id, supervisorId: context.user.id },
					}),
					with: { user: { columns: { name: true, phoneNumber: true } } },
				}),
			);

			if (!student) throw getError("NOT_FOUND", "Student not found");

			if (!student.user?.phoneNumber) {
				throw getError("BAD_REQUEST", "Student has no phone number");
			}

			const link = appOrigin(
				context.req.url,
				`/analytics/students/${input.id}`,
			);

			await notifyStudentReport({
				name: student.user.name,
				phoneNumber: student.user.phoneNumber,
				link,
			});

			return { link };
		}),
	addNote: getRolesProcedure(["admin", "scheduler", "teacher"])
		.input(
			noteZod.pick({ text: true }).extend({
				id: z.string(),
				text: z.string().trim().min(1, "Note cannot be empty"),
			}),
		)
		.handler(async ({ input, context }) => {
			const note = {
				text: input.text,
				writterBy: context.user.id,
				createdAt: new Date().toISOString(),
			};

			const updated = await tryAPI(
				"db-core-add-student-note",
				db
					.update(schema.student)
					.set({
						notes: sql`${schema.student.notes} || ${JSON.stringify([note])}::jsonb`,
					})
					.where(
						MapRole(context.role, {
							admin: eq(schema.student.id, input.id),
							scheduler: and(
								eq(schema.student.id, input.id),
								eq(schema.student.supervisorId, context.user.id),
							),
							teacher: and(
								eq(schema.student.id, input.id),
								eq(schema.student.mentorId, context.user.id),
							),
						}),
					)
					.returning({ notes: schema.student.notes }),
			);

			const [row] = updated ?? [];

			if (!row) throw getError("NOT_FOUND", "Student not found");

			return { notes: row.notes };
		}),
	create: getRolesProcedure(["admin", "enrollment_advisor"])
		.input(
			z.object({
				user: InsertUserSchema.pick({
					name: true,
					email: true,
					phoneNumber: true,
				}),
				student: InsertStudentSchema.pick({
					program: true,
					mentorId: true,
					supervisorId: true,
					schooling: true,
					age: true,
					grade: true,
					country: true,
					currency: true,
					languages: true,
					address: true,
					amount: true,
					remaining: true,
				}),
				password: z
					.string()
					.min(6, "Password must be at least 6 characters")
					.optional(),
			}),
		)
		.handler(async ({ input }) => {
			const { user, student } = input;
			const password =
				input.password?.trim() ||
				generateDefaultPassword({
					name: user.name,
					email: user.email,
					number: user.phoneNumber,
				});

			const createdUser = await tryAPI(
				"db-core-create-student-account",
				auth.api.createUser({
					body: {
						name: user.name,
						email: user.email,
						password,
						role: "student",
						data: {
							phoneNumber: user.phoneNumber,
							phoneNumberVerified: false,
						},
					},
				}),
			);

			if (!createdUser?.user) {
				throw getError(
					"INTERNAL_SERVER_ERROR",
					"Failed to create student account",
				);
			}

			await tryAPI(
				"db-core-create-student",
				db
					.insert(schema.student)
					.values({
						id: createdUser.user.id,
						paid: false,
						...student,
					})
					.onConflictDoNothing(),
			);

			await sendWelcomeAccountEmail({
				name: user.name,
				email: user.email,
				password,
			});

			return createdUser.user;
		}),
	listCourses: getRolesProcedure(["admin", "financier"])
		.input(z.object({ studentId: z.string() }))
		.handler(async ({ input }) => {
			const rows = await getAPI(
				"db-core-list-student-courses",
				db.query.studentCourse.findMany({
					where: { studentId: input.studentId },
					with: { courseInfo: true },
					orderBy: { enrolledAt: "desc" },
				}),
				[],
			);

			return rows.map((row) => ({
				id: row.id,
				courseId: row.courseId,
				name: row.courseInfo?.name ?? "Unknown course",
				enrolledAt: row.enrolledAt,
				expiresAt: row.expiresAt,
				isExpired: row.expiresAt ? row.expiresAt <= new Date() : false,
				amount: row.amount,
				remaining: row.remaining,
				currency: row.currency,
			}));
		}),
	addCourse: getRolesProcedure(["admin"])
		.input(
			z.object({
				studentId: z.string(),
				courseId: z.string(),
				expiresAt: z.date().nullable(),
				amount: z.number().int().min(0).default(0),
				remaining: z.number().int().min(0).default(0),
				currency: CurrencyZod.default("INR"),
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-add-student-course",
				db
					.insert(schema.studentCourse)
					.values({
						studentId: input.studentId,
						courseId: input.courseId,
						expiresAt: input.expiresAt,
						amount: input.amount,
						remaining: input.remaining,
						currency: input.currency,
					})
					.onConflictDoUpdate({
						target: [
							schema.studentCourse.studentId,
							schema.studentCourse.courseId,
						],
						set: {
							expiresAt: input.expiresAt,
							amount: input.amount,
							remaining: input.remaining,
							currency: input.currency,
						},
					})
					.returning(),
			);
		}),
	removeCourse: getRolesProcedure(["admin"])
		.input(
			z.object({
				studentId: z.string(),
				courseId: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			await tryAPI(
				"db-core-remove-student-course",
				db
					.delete(schema.studentCourse)
					.where(
						and(
							eq(schema.studentCourse.studentId, input.studentId),
							eq(schema.studentCourse.courseId, input.courseId),
						),
					),
			);

			return { success: true };
		}),
	updateCoursePayment: getRolesProcedure(["admin", "financier"])
		.input(
			z
				.object({
					studentId: z.string().min(1),
					courseId: z.string().min(1),
					amount: z.number().int().min(0),
					remaining: z.number().int().min(0),
					currency: CurrencyZod.optional(),
				})
				.refine((v) => v.remaining <= v.amount, {
					message: "Remaining cannot be more than the course amount",
				}),
		)
		.handler(async ({ input }) => {
			const rows = await tryAPI(
				"db-core-update-student-course-payment",
				db
					.update(schema.studentCourse)
					.set({
						amount: input.amount,
						remaining: input.remaining,
						...(input.currency ? { currency: input.currency } : {}),
					})
					.where(
						and(
							eq(schema.studentCourse.studentId, input.studentId),
							eq(schema.studentCourse.courseId, input.courseId),
						),
					)
					.returning(),
			);

			if (!rows?.[0]) {
				throw getError("NOT_FOUND", "Student is not enrolled in this course");
			}

			return rows[0];
		}),
};
