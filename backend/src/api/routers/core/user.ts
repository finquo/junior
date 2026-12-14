import { or, sql } from "drizzle-orm";
import z from "zod";
import { getAPI, getRolesProcedure, tryAPI } from "@/api/procedure";
import { generateDefaultPassword } from "@/auth/config";
import { roleEnumZod } from "@/auth/permissions";
import { sendWelcomeAccountEmail } from "@/chat/email";
import { schema } from "@/db";
import { InsertUserSchema } from "@/db/zod";
import { auth, db } from "@/services";

export const userRouter = {
	getUser: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-get-user",
				db.query.user.findFirst({
					where: {
						id: input.id,
					},
					with: {
						schedulerData: true,
						teacherData: true,
						studentData: true,
					},
				}),
			);
		}),
	search: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				query: z.string().min(3, { message: "Type at least 3 letters" }),
			}),
		)
		.handler(async ({ input: { query } }) => {
			return await getAPI(
				"db-core-search-users-query",
				db
					.select()
					.from(schema.user)
					.where(
						or(
							sql`${schema.user.name} % ${query}`,
							sql`${schema.user.email} % ${query}`,
						),
					)
					.orderBy(
						sql`GREATEST(similarity(${schema.user.name}, ${query}), similarity(${schema.user.email}, ${query})) DESC`,
					),
				[],
			);
		}),
	createAccount: getRolesProcedure(["admin", "enrollment_advisor"])
		.input(
			InsertUserSchema.pick({
				name: true,
				email: true,
				phoneNumber: true,
			}).extend({
				password: z.string().optional(),
				role: roleEnumZod.default("user"),
			}),
		)
		.handler(async ({ input }) => {
			const { phoneNumber, role, password: rawPassword, ...body } = input;
			const password =
				rawPassword?.trim() ||
				generateDefaultPassword({
					name: body.name,
					email: body.email,
					number: phoneNumber,
				});

			const createdUser = await tryAPI(
				"db-core-create-account",
				auth.api.createUser({
					body: {
						...body,
						password,
						role,
						data: { phoneNumber },
					},
				}),
			);

			if (createdUser?.user) {
				await sendWelcomeAccountEmail({
					name: body.name,
					email: body.email,
					password,
				});
			}

			return createdUser;
		}),
};
