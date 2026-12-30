import { getLocaleName } from "utils";
import { getAPI, getRolesProcedure, publicProcedure } from "@/api/procedure";
import { db } from "@/services";
import { MapRole } from "@/utils/role";

export const sidebarRouter = {
	example: publicProcedure.handler(() => [
		{
			title: "Title",
			id: "1234567890",
			tooltip: undefined as string | undefined,
		},
	]),
	schedulers: getRolesProcedure(["admin", "qa_auditor"]).handler(
		async ({ context }) => {
			const data = await getAPI(
				"db-sidebar-get-schedulers-query",
				db.query.scheduler.findMany({
					where: MapRole(context.role, {
						admin: {},
						qa_auditor: {},
					}),
					orderBy: { createdAt: "desc" },
					limit: 5,
					with: {
						user: true,
					},
				}),
				[],
			);

			return data.map((item) => ({
				id: item.id,
				title: item.user?.name ?? item.id,
			}));
		},
	),
	teachers: getRolesProcedure([
		"admin",
		"scheduler",
		"qa_auditor",
		"financier",
	]).handler(async ({ context }) => {
		const data = await getAPI(
			"db-sidebar-get-teachers-query",
			db.query.teacher.findMany({
				where: MapRole(context.role, {
					admin: {},
					qa_auditor: {},
					financier: {},
					scheduler: {
						supervisorId: context.user.id,
					},
				}),
				orderBy: { createdAt: "desc" },
				limit: 5,
				with: {
					user: true,
				},
			}),
			[],
		);

		return data.map((item) => ({
			id: item.id,
			title: item.user?.name ?? item.id,
		}));
	}),
	students: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async ({ context }) => {
		const data = await getAPI(
			"db-sidebar-get-students-query",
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
				limit: 5,
				with: {
					user: true,
				},
			}),
			[],
		);

		return data.map((item) => ({
			id: item.id,
			title: item.user?.name ?? item.id,
		}));
	}),
	slots: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"qa_auditor",
		"financier",
	]).handler(async ({ context }) => {
		const data = await getAPI(
			"db-sidebar-get-slots-query",
			db.query.slot.findMany({
				where: MapRole(context.role, {
					admin: {},
					qa_auditor: {},
					financier: {},
					scheduler: {
						schedulerId: context.user.id,
					},
					teacher: {
						teacherId: context.user.id,
					},
				}),
				orderBy: {
					startTime: "desc",
				},
				limit: 5,
				with: {
					teacher: { with: { user: true } },
					student: { with: { user: true } },
					lesson: true,
				},
			}),
			[],
		);

		return data.map((item) => ({
			id: item.id,
			title: item.lesson?.name
				? `${item.lesson.name} (${item.student?.user?.name ?? "Student"})`
				: (item.student?.user?.name ?? "Slot"),
		}));
	}),
	programs: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async () => {
		const data = await getAPI(
			"db-sidebar-get-programs-query",
			db.query.program.findMany({
				orderBy: { name: "asc" },
			}),
			[],
		);

		return data.map((program) => ({
			id: program.id,
			title: program.name,
			tooltip: program.name,
		}));
	}),
	courses: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async () => {
		const data = await getAPI(
			"db-sidebar-get-courses-query",
			db.query.course.findMany({
				orderBy: { name: "asc" },
			}),
			[],
		);

		return data.map((course) => ({
			id: course.id,
			title: course.name,
			tooltip: `${course.name} (${getLocaleName(course.language)})`,
		}));
	}),
	modules: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async () => {
		const data = await getAPI(
			"db-sidebar-get-modules-query",
			db.query.module.findMany({
				orderBy: { name: "asc" },
				limit: 5,
				with: { courseInfo: true },
			}),
			[],
		);

		return data.map((module) => ({
			id: module.id,
			title: module.courseInfo?.name
				? `${module.name} (${module.courseInfo.name})`
				: module.name,
		}));
	}),
	coupons: getRolesProcedure(["admin"]).handler(async () => {
		const data = await getAPI(
			"db-sidebar-get-coupons-query",
			db.query.coupon.findMany({
				orderBy: { createdAt: "desc" },
				limit: 5,
			}),
			[],
		);

		return data.map((coupon) => ({
			id: coupon.id,
			title: coupon.code,
			tooltip: coupon.title
				? `${coupon.code} (${coupon.percentage}% off) — ${coupon.title}`
				: `${coupon.code} (${coupon.percentage}% off)`,
		}));
	}),
};
