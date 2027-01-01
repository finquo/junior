import {
	and,
	asc,
	count,
	desc,
	eq,
	gt,
	inArray,
	isNull,
	lt,
	or,
	sql,
} from "drizzle-orm";
import z from "zod";
import { schema } from "@/db";
import { db } from "@/services";
import { MapRole } from "@/utils/role";
import { getAPI, getRolesProcedure } from "../procedure";

const getRows = <D extends unknown[]>(tag: string, promise: Promise<D>) =>
	getAPI(tag, promise, [] as unknown as D);

const rangeInput = z.object({ days: z.number().int().min(1).max(365) });

const since = (days: number) =>
	sql`NOW() - make_interval(days => ${days}::int)`;

const dayText = (column: Parameters<typeof sql>[1]) =>
	sql<string>`to_char(${column}, 'YYYY-MM-DD')`;

const dashboardRoles = ["admin", "scheduler", "teacher", "financier"] as const;
const moneyRoles = ["admin", "scheduler", "financier"] as const;

const dashboardProcedure = getRolesProcedure(dashboardRoles);
const moneyProcedure = getRolesProcedure(moneyRoles);

/** Students the caller may see: scheduler = supervised, teacher = mentored. */
const getStudentScope = (
	role: (typeof dashboardRoles)[number],
	userId: string,
) =>
	MapRole(role, {
		admin: sql`true`,
		financier: sql`true`,
		scheduler: eq(schema.student.supervisorId, userId),
		teacher: eq(schema.student.mentorId, userId),
	});

/** Slots the caller may see: scheduler = own scheduled, teacher = own taught. */
const getSlotScope = (role: (typeof dashboardRoles)[number], userId: string) =>
	MapRole(role, {
		admin: sql`true`,
		financier: sql`true`,
		scheduler: eq(schema.slot.schedulerId, userId),
		teacher: eq(schema.slot.teacherId, userId),
	});

/** `column IN (ids of the students the caller may see)` */
const inStudents = (
	column: Parameters<typeof inArray>[0],
	role: (typeof dashboardRoles)[number],
	userId: string,
) =>
	inArray(
		column,
		db
			.select({ id: schema.student.id })
			.from(schema.student)
			.where(getStudentScope(role, userId)),
	);

const isAdminOrFinancier = (role: (typeof dashboardRoles)[number]) =>
	role === "admin" || role === "financier";

export const dashboardRouter = {
	kpis: dashboardProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			const { days } = input;
			const { role } = context;
			const userId = context.user.id;
			const canSeeMoney = role !== "teacher";

			const [
				studentRows,
				sessionRows,
				programRevenue,
				orderRevenue,
				feedbackRows,
			] = await Promise.all([
				getRows(
					"db-dashboard-kpis-students",
					db
						.select({
							total: count(),
							joined: sql<number>`COUNT(*) FILTER (WHERE ${schema.student.createdAt} >= ${since(days)})::int`,
							active: sql<number>`COUNT(*) FILTER (WHERE ${schema.student.lastActivity} >= ${since(days)})::int`,
							inProgram: sql<number>`COUNT(*) FILTER (WHERE ${schema.student.program} IS NOT NULL)::int`,
						})
						.from(schema.student)
						.where(getStudentScope(role, userId)),
				),
				getRows(
					"db-dashboard-kpis-sessions",
					db
						.select({
							total: count(),
							attended: sql<number>`COUNT(*) FILTER (WHERE ${schema.slot.status} = 'attended')::int`,
							rescheduled: sql<number>`COUNT(*) FILTER (WHERE ${schema.slot.status} IN ('rescheduled', 'request_reschedule'))::int`,
						})
						.from(schema.slot)
						.where(
							and(
								getSlotScope(role, userId),
								sql`${schema.slot.startTime} >= ${since(days)}`,
								sql`${schema.slot.startTime} <= NOW()`,
							),
						),
				),
				canSeeMoney
					? getRows(
							"db-dashboard-kpis-program-revenue",
							db
								.select({
									currency: schema.programPayment.currency,
									amount: sql<number>`COALESCE(SUM(${schema.programPayment.amount}), 0)::int`,
								})
								.from(schema.programPayment)
								.where(
									and(
										inStudents(schema.programPayment.studentId, role, userId),
										sql`${schema.programPayment.paidAt} >= ${since(days)}`,
									),
								)
								.groupBy(schema.programPayment.currency),
						)
					: [],
				isAdminOrFinancier(role)
					? getRows(
							"db-dashboard-kpis-order-revenue",
							db
								.select({
									currency: schema.purchaseOrder.currency,
									amount: sql<number>`COALESCE(SUM(${schema.purchaseOrder.amount}), 0)::int`,
								})
								.from(schema.purchaseOrder)
								.where(
									and(
										eq(schema.purchaseOrder.status, "paid"),
										sql`${schema.purchaseOrder.paidAt} >= ${since(days)}`,
									),
								)
								.groupBy(schema.purchaseOrder.currency),
						)
					: [],
				role === "admin"
					? getRows(
							"db-dashboard-kpis-feedback",
							db
								.select({ pending: count() })
								.from(schema.feedback)
								.where(eq(schema.feedback.status, "pending")),
						)
					: [],
			]);

			const revenue = new Map<string, number>();
			for (const row of [...programRevenue, ...orderRevenue]) {
				revenue.set(
					row.currency,
					(revenue.get(row.currency) ?? 0) + row.amount,
				);
			}

			return {
				students: studentRows[0],
				sessions: sessionRows[0],
				revenue: canSeeMoney
					? [...revenue].map(([currency, amount]) => ({ currency, amount }))
					: null,
				pendingFeedback:
					role === "admin" ? (feedbackRows[0]?.pending ?? 0) : null,
			};
		}),

	usersPerCourse: dashboardProcedure.handler(async ({ context }) => {
		return await getAPI(
			"db-dashboard-users-per-course",
			db
				.select({
					id: schema.course.id,
					name: schema.course.name,
					language: schema.course.language,
					students: count(schema.studentCourse.id),
					active: sql<number>`COUNT(${schema.studentCourse.id}) FILTER (WHERE ${schema.studentCourse.expiresAt} IS NULL OR ${schema.studentCourse.expiresAt} > NOW())::int`,
				})
				.from(schema.course)
				.leftJoin(
					schema.studentCourse,
					and(
						eq(schema.studentCourse.courseId, schema.course.id),
						inStudents(
							schema.studentCourse.studentId,
							context.role,
							context.user.id,
						),
					),
				)
				.groupBy(schema.course.id, schema.course.name, schema.course.language)
				.orderBy(desc(count(schema.studentCourse.id))),
			[],
		);
	}),

	usersPerProgram: dashboardProcedure.handler(async ({ context }) => {
		return await getAPI(
			"db-dashboard-users-per-program",
			db
				.select({
					id: schema.program.id,
					name: schema.program.name,
					students: count(schema.student.id),
				})
				.from(schema.program)
				.leftJoin(
					schema.student,
					and(
						eq(schema.student.program, schema.program.id),
						getStudentScope(context.role, context.user.id),
					),
				)
				.groupBy(schema.program.id, schema.program.name)
				.orderBy(desc(count(schema.student.id))),
			[],
		);
	}),

	attention: dashboardProcedure.handler(async ({ context }) => {
		const { role } = context;
		const userId = context.user.id;
		const studentScope = getStudentScope(role, userId);
		const slotScope = getSlotScope(role, userId);

		const [
			balance,
			idle,
			failedOrders,
			feedback,
			expiring,
			missedSessions,
			rescheduleRequests,
		] = await Promise.all([
			role === "teacher"
				? []
				: getRows(
						"db-dashboard-attention-balance",
						db
							.select({ total: count() })
							.from(schema.student)
							.where(and(studentScope, gt(schema.student.remaining, 0))),
					),
			getRows(
				"db-dashboard-attention-idle",
				db
					.select({ total: count() })
					.from(schema.student)
					.where(
						and(
							studentScope,
							or(
								lt(schema.student.lastActivity, sql`${since(14)}`),
								and(
									isNull(schema.student.lastActivity),
									lt(schema.student.createdAt, sql`${since(14)}`),
								),
							),
						),
					),
			),
			isAdminOrFinancier(role)
				? getRows(
						"db-dashboard-attention-failed-orders",
						db
							.select({ total: count() })
							.from(schema.purchaseOrder)
							.where(
								and(
									eq(schema.purchaseOrder.status, "failed"),
									sql`${schema.purchaseOrder.createdAt} >= ${since(30)}`,
								),
							),
					)
				: [],
			role === "admin"
				? getRows(
						"db-dashboard-attention-feedback",
						db
							.select({ total: count() })
							.from(schema.feedback)
							.where(eq(schema.feedback.status, "pending")),
					)
				: [],
			role === "teacher"
				? []
				: getRows(
						"db-dashboard-attention-expiring",
						db
							.select({ total: count() })
							.from(schema.studentCourse)
							.where(
								and(
									inStudents(schema.studentCourse.studentId, role, userId),
									sql`${schema.studentCourse.expiresAt} > NOW()`,
									sql`${schema.studentCourse.expiresAt} <= NOW() + interval '14 days'`,
								),
							),
					),
			getRows(
				"db-dashboard-attention-missed-sessions",
				db
					.select({ total: count() })
					.from(schema.slot)
					.where(
						and(
							slotScope,
							eq(schema.slot.status, "scheduled"),
							sql`${schema.slot.expectedEndTime} < NOW()`,
						),
					),
			),
			getRows(
				"db-dashboard-attention-reschedule-requests",
				db
					.select({ total: count() })
					.from(schema.slot)
					.where(and(slotScope, eq(schema.slot.status, "request_reschedule"))),
			),
		]);

		// `null` means the caller's role is not allowed to see that number.
		return {
			studentsWithBalance: role === "teacher" ? null : (balance[0]?.total ?? 0),
			idleStudents: idle[0]?.total ?? 0,
			failedOrders: isAdminOrFinancier(role)
				? (failedOrders[0]?.total ?? 0)
				: null,
			pendingFeedback: role === "admin" ? (feedback[0]?.total ?? 0) : null,
			expiringEnrollments:
				role === "teacher" ? null : (expiring[0]?.total ?? 0),
			missedSessions: missedSessions[0]?.total ?? 0,
			rescheduleRequests: rescheduleRequests[0]?.total ?? 0,
		};
	}),

	activity: dashboardProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			const day = dayText(schema.studentDailyActivity.day);

			return await getAPI(
				"db-dashboard-activity",
				db
					.select({
						date: day,
						activeStudents: sql<number>`COUNT(DISTINCT ${schema.studentDailyActivity.studentId})::int`,
						watchMinutes: sql<number>`(COALESCE(SUM(${schema.studentDailyActivity.watchSeconds}), 0) / 60)::int`,
						videoClicks: sql<number>`COALESCE(SUM(${schema.studentDailyActivity.videoClicks}), 0)::int`,
						quizSubmits: sql<number>`COALESCE(SUM(${schema.studentDailyActivity.quizSubmits}), 0)::int`,
						classesAttended: sql<number>`COALESCE(SUM(${schema.studentDailyActivity.classesAttended}), 0)::int`,
					})
					.from(schema.studentDailyActivity)
					.where(
						and(
							inStudents(
								schema.studentDailyActivity.studentId,
								context.role,
								context.user.id,
							),
							sql`${schema.studentDailyActivity.day} >= CURRENT_DATE - ${input.days}::int`,
						),
					)
					.groupBy(day)
					.orderBy(asc(day)),
				[],
			);
		}),

	sessions: dashboardProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			const day = dayText(schema.slot.startTime);
			const range = and(
				getSlotScope(context.role, context.user.id),
				sql`${schema.slot.startTime} >= ${since(input.days)}`,
				sql`${schema.slot.startTime} <= NOW()`,
			);

			const [daily, byStatus] = await Promise.all([
				getAPI(
					"db-dashboard-sessions-daily",
					db
						.select({
							date: day,
							total: count(),
							attended: sql<number>`COUNT(*) FILTER (WHERE ${schema.slot.status} = 'attended')::int`,
						})
						.from(schema.slot)
						.where(range)
						.groupBy(day)
						.orderBy(asc(day)),
					[],
				),
				getAPI(
					"db-dashboard-sessions-status",
					db
						.select({ status: schema.slot.status, count: count() })
						.from(schema.slot)
						.where(range)
						.groupBy(schema.slot.status),
					[],
				),
			]);

			return { daily, byStatus };
		}),

	upcoming: dashboardProcedure
		.input(
			z
				.object({ limit: z.number().int().min(1).max(50).optional() })
				.optional(),
		)
		.handler(async ({ input, context }) => {
			return await getAPI(
				"db-dashboard-upcoming",
				db.query.slot.findMany({
					where: {
						expectedEndTime: { gte: new Date() },
						status: { ne: "attended" },
						...MapRole(context.role, {
							admin: {},
							financier: {},
							scheduler: { schedulerId: context.user.id },
							teacher: { teacherId: context.user.id },
						}),
					},
					orderBy: { startTime: "asc" },
					limit: input?.limit ?? 8,
					with: {
						teacher: { with: { user: true } },
						student: { with: { user: true } },
						lesson: true,
					},
				}),
				[],
			);
		}),

	past: dashboardProcedure
		.input(
			z
				.object({ limit: z.number().int().min(1).max(50).optional() })
				.optional(),
		)
		.handler(async ({ input, context }) => {
			return await getAPI(
				"db-dashboard-past",
				db.query.slot.findMany({
					where: {
						expectedEndTime: { lt: new Date() },
						...MapRole(context.role, {
							admin: {},
							financier: {},
							scheduler: { schedulerId: context.user.id },
							teacher: { teacherId: context.user.id },
						}),
					},
					orderBy: { startTime: "desc" },
					limit: input?.limit ?? 20,
					with: {
						teacher: { with: { user: true } },
						student: { with: { user: true } },
						lesson: true,
					},
				}),
				[],
			);
		}),

	teachers: moneyProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			return await getAPI(
				"db-dashboard-teachers",
				db
					.select({
						id: schema.teacher.id,
						name: schema.user.name,
						image: schema.user.image,
						sessions: count(schema.slot.id),
						attended: sql<number>`COUNT(${schema.slot.id}) FILTER (WHERE ${schema.slot.status} = 'attended')::int`,
						rescheduled: sql<number>`COUNT(${schema.slot.id}) FILTER (WHERE ${schema.slot.status} IN ('rescheduled', 'request_reschedule'))::int`,
					})
					.from(schema.teacher)
					.innerJoin(schema.user, eq(schema.teacher.id, schema.user.id))
					.leftJoin(
						schema.slot,
						and(
							eq(schema.slot.teacherId, schema.teacher.id),
							getSlotScope(context.role, context.user.id),
							sql`${schema.slot.startTime} >= ${since(input.days)}`,
							sql`${schema.slot.startTime} <= NOW()`,
						),
					)
					.groupBy(schema.teacher.id, schema.user.name, schema.user.image)
					.having(
						context.role === "scheduler"
							? gt(count(schema.slot.id), 0)
							: undefined,
					)
					.orderBy(desc(count(schema.slot.id)))
					.limit(10),
				[],
			);
		}),

	students: dashboardProcedure
		.input(
			z.object({
				page: z.number().int().min(0),
				idleDays: z.number().int().min(1).max(365).optional(),
			}),
		)
		.handler(async ({ input, context }) => {
			const pageSize = 20;
			const { role } = context;
			const userId = context.user.id;
			const where = and(
				getStudentScope(role, userId),
				input.idleDays
					? or(
							lt(schema.student.lastActivity, sql`${since(input.idleDays)}`),
							and(
								isNull(schema.student.lastActivity),
								lt(schema.student.createdAt, sql`${since(input.idleDays)}`),
							),
						)
					: undefined,
			);

			const [rows, totalRows] = await Promise.all([
				getAPI(
					"db-dashboard-students",
					db
						.select({
							id: schema.student.id,
							name: schema.user.name,
							image: schema.user.image,
							programId: schema.student.program,
							programName: schema.program.name,
							streak: schema.student.streak,
							points: schema.student.points,
							lastActivity: schema.student.lastActivity,
						})
						.from(schema.student)
						.innerJoin(schema.user, eq(schema.student.id, schema.user.id))
						.leftJoin(
							schema.program,
							eq(schema.student.program, schema.program.id),
						)
						.where(where)
						.orderBy(sql`${schema.student.lastActivity} DESC NULLS LAST`)
						.limit(pageSize)
						.offset(input.page * pageSize),
					[],
				),
				getRows(
					"db-dashboard-students-total",
					db.select({ total: count() }).from(schema.student).where(where),
				),
			]);

			const ids = rows.map((row) => row.id);

			const [activityRows, courseRows] =
				ids.length === 0
					? [[], []]
					: await Promise.all([
							getAPI(
								"db-dashboard-students-activity",
								db
									.select({
										studentId: schema.studentDailyActivity.studentId,
										date: dayText(schema.studentDailyActivity.day),
										value: sql<number>`(${schema.studentDailyActivity.watchSeconds} / 60 + ${schema.studentDailyActivity.videoClicks} + ${schema.studentDailyActivity.quizSubmits} + ${schema.studentDailyActivity.classesAttended})::int`,
									})
									.from(schema.studentDailyActivity)
									.where(
										and(
											inArray(schema.studentDailyActivity.studentId, ids),
											sql`${schema.studentDailyActivity.day} >= CURRENT_DATE - 13`,
										),
									),
								[],
							),
							getAPI(
								"db-dashboard-students-courses",
								db
									.select({
										studentId: schema.studentCourse.studentId,
										courses: count(),
									})
									.from(schema.studentCourse)
									.where(inArray(schema.studentCourse.studentId, ids))
									.groupBy(schema.studentCourse.studentId),
								[],
							),
						]);

			const days = Array.from({ length: 14 }, (_, i) => {
				const date = new Date();
				date.setDate(date.getDate() - (13 - i));
				return date.toISOString().slice(0, 10);
			});

			return {
				pageSize,
				total: totalRows[0]?.total ?? 0,
				rows: rows.map((row) => ({
					...row,
					courses:
						courseRows.find((course) => course.studentId === row.id)?.courses ??
						0,
					activity: days.map((date) => ({
						date,
						value:
							activityRows.find(
								(activity) =>
									activity.studentId === row.id && activity.date === date,
							)?.value ?? 0,
					})),
				})),
			};
		}),

	courses: dashboardProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			return await getAPI(
				"db-dashboard-courses",
				db
					.select({
						id: schema.course.id,
						name: schema.course.name,
						language: schema.course.language,
						enrolled: count(schema.studentCourse.id),
						joined: sql<number>`COUNT(${schema.studentCourse.id}) FILTER (WHERE ${schema.studentCourse.enrolledAt} >= ${since(input.days)})::int`,
						active: sql<number>`COUNT(${schema.studentCourse.id}) FILTER (WHERE ${schema.studentCourse.expiresAt} IS NULL OR ${schema.studentCourse.expiresAt} > NOW())::int`,
						completed: sql<number>`COUNT(${schema.studentCourse.id}) FILTER (WHERE ${schema.studentCourse.completed})::int`,
					})
					.from(schema.course)
					.leftJoin(
						schema.studentCourse,
						and(
							eq(schema.studentCourse.courseId, schema.course.id),
							inStudents(
								schema.studentCourse.studentId,
								context.role,
								context.user.id,
							),
						),
					)
					.groupBy(schema.course.id, schema.course.name, schema.course.language)
					.orderBy(desc(count(schema.studentCourse.id))),
				[],
			);
		}),

	revenue: moneyProcedure
		.input(rangeInput)
		.handler(async ({ input, context }) => {
			const { role } = context;
			const userId = context.user.id;
			const programDay = dayText(schema.programPayment.paidAt);
			const orderDay = dayText(schema.purchaseOrder.paidAt);

			const [programReceivables, courseReceivables, programDaily, orderDaily] =
				await Promise.all([
					getAPI(
						"db-dashboard-revenue-program-receivables",
						db
							.select({
								currency: sql<string>`COALESCE(${schema.student.currency}, 'INR')`,
								billed: sql<number>`COALESCE(SUM(${schema.student.amount}), 0)::int`,
								remaining: sql<number>`COALESCE(SUM(${schema.student.remaining}), 0)::int`,
							})
							.from(schema.student)
							.where(getStudentScope(role, userId))
							.groupBy(sql`COALESCE(${schema.student.currency}, 'INR')`),
						[],
					),
					getAPI(
						"db-dashboard-revenue-course-receivables",
						db
							.select({
								currency: schema.studentCourse.currency,
								billed: sql<number>`COALESCE(SUM(${schema.studentCourse.amount}), 0)::int`,
								remaining: sql<number>`COALESCE(SUM(${schema.studentCourse.remaining}), 0)::int`,
							})
							.from(schema.studentCourse)
							.where(inStudents(schema.studentCourse.studentId, role, userId))
							.groupBy(schema.studentCourse.currency),
						[],
					),
					getAPI(
						"db-dashboard-revenue-program-daily",
						db
							.select({
								date: programDay,
								currency: schema.programPayment.currency,
								amount: sql<number>`COALESCE(SUM(${schema.programPayment.amount}), 0)::int`,
							})
							.from(schema.programPayment)
							.where(
								and(
									inStudents(schema.programPayment.studentId, role, userId),
									sql`${schema.programPayment.paidAt} >= ${since(input.days)}`,
								),
							)
							.groupBy(programDay, schema.programPayment.currency),
						[],
					),
					// Orders are not linked to a student, so only roles that see every order get them.
					isAdminOrFinancier(role)
						? getAPI(
								"db-dashboard-revenue-order-daily",
								db
									.select({
										date: orderDay,
										currency: schema.purchaseOrder.currency,
										amount: sql<number>`COALESCE(SUM(${schema.purchaseOrder.amount}), 0)::int`,
									})
									.from(schema.purchaseOrder)
									.where(
										and(
											eq(schema.purchaseOrder.status, "paid"),
											eq(schema.purchaseOrder.type, "course"),
											sql`${schema.purchaseOrder.paidAt} >= ${since(input.days)}`,
										),
									)
									.groupBy(orderDay, schema.purchaseOrder.currency),
								[],
							)
						: [],
				]);

			const daily = [
				...programDaily.map((row) => ({ ...row, source: "program" as const })),
				...orderDaily.map((row) => ({ ...row, source: "course" as const })),
			].sort((a, b) => a.date.localeCompare(b.date));

			return {
				receivables: [
					...programReceivables.map((row) => ({
						source: "program" as const,
						...row,
					})),
					...courseReceivables.map((row) => ({
						source: "course" as const,
						...row,
					})),
				],
				daily,
			};
		}),
};
