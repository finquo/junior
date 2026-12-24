import { tryAPI } from "@/api/procedure";
import { db } from "@/services";

/** The phone number is the unique thing; the email is the fallback. */
export const findBuyer = async (email?: string, phoneNumber?: string) => {
	const byPhone = phoneNumber
		? await tryAPI(
				"cashfree-find-user-by-phone",
				db.query.user.findFirst({
					where: { phoneNumber },
					columns: { id: true, role: true, createdAt: true },
				}),
			)
		: undefined;

	const byEmail = email
		? await tryAPI(
				"cashfree-find-user-by-email",
				db.query.user.findFirst({
					where: { email },
					columns: { id: true, role: true, createdAt: true },
				}),
			)
		: undefined;

	const user = byPhone ?? byEmail;
	const phoneStaff = !!byPhone && byPhone.role !== "student";
	const emailStaff = !!byEmail && byEmail.role !== "student";

	return {
		user,
		matchedBy: byPhone
			? ("phone" as const)
			: byEmail
				? ("email" as const)
				: null,
		/** Phone and email belong to two different accounts. The phone one wins. */
		conflict: !!byPhone && !!byEmail && byPhone.id !== byEmail.id,
		/** Either account exists with a non-student role. */
		nonStudent: phoneStaff || emailStaff,
		/** Which input(s) belong to a non-student account. */
		staffBy:
			phoneStaff && emailStaff
				? ("both" as const)
				: phoneStaff
					? ("phone" as const)
					: emailStaff
						? ("email" as const)
						: null,
	};
};

/** Course ids the student already has with an unexpired enrolment. */
export const findOwnedCourses = async (studentId: string, ids: string[]) => {
	const rows = await tryAPI(
		"cashfree-find-owned-courses",
		db.query.studentCourse.findMany({
			where: { studentId, courseId: { in: ids } },
			columns: { courseId: true, expiresAt: true },
		}),
		[],
	);

	const now = new Date();

	return (rows ?? [])
		.filter((row) => !row.expiresAt || row.expiresAt > now)
		.map((row) => row.courseId);
};
