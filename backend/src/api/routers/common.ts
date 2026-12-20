import { eq } from "drizzle-orm";
import { Countries, Currencies, Languages, PhoneNumberZod } from "utils";
import z from "zod";
import {
	getLambdaLogs,
	getMonitoringMetrics,
	getPathTraffic,
} from "@/aws/monitoring";
import { LambdaTargetZod, MonitoringRangeZod } from "@/config/monitoring";
import { schema } from "@/db";
import { createProfileImageUploadURL, hasProfileImage } from "@/profile/bucket";
import { ProfileImageContentTypeZod } from "@/profile/config";
import { getProfileImageUrl } from "@/profile/paths";
import { db } from "@/services";
import {
	getError,
	getRolesProcedure,
	protectedProcedure,
	publicProcedure,
	tryAPI,
} from "../procedure";

export const commonRouter = {
	getMe: protectedProcedure.handler(async ({ context }) => {
		const user = await tryAPI(
			"db-common-get-user",
			db.query.user.findFirst({
				where: {
					id: context.user.id,
				},
				with: {
					schedulerData: true,
					teacherData: true,
					studentData: true,
				},
			}),
		);

		if (user) {
			switch (user.role) {
				case "student":
					return {
						...user,
						data: user["studentData"],
						role: "student",
					} as const;
				case "teacher":
					return {
						...user,
						data: user["teacherData"],
						role: "teacher",
					} as const;
				case "scheduler":
					return {
						...user,
						data: user["schedulerData"],
						role: "scheduler",
					} as const;
			}
		}
	}),
	getUser: protectedProcedure
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-common-get-user",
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
	getLesson: protectedProcedure
		.input(
			z.object({
				id: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			// Demo sandbox lesson. Remove this branch before deploying.
			if (input.id === "demo") {
				const now = new Date();

				return {
					id: "demo",
					name: "Demo lesson",
					description: "A sample lesson for the demo meeting.",
					language: "en-IN",
					program: null,
					quiz: null,
					period: "0 hours 45 minutes",
					createdAt: now,
					updatedAt: now,
					programInfo: null,
				} as const;
			}

			return await tryAPI(
				"db-common-get-lesson",
				db.query.lesson.findFirst({
					where: {
						id: input.id,
					},
					with: {
						programInfo: true,
					},
				}),
			);
		}),
	updatePhoneNumber: protectedProcedure
		.input(
			z.object({
				phoneNumber: PhoneNumberZod.nullable(),
			}),
		)
		.handler(async ({ input, context }) => {
			return await tryAPI(
				"db-common-update-phone-number",
				db
					.update(schema.user)
					.set({
						phoneNumber: input.phoneNumber,
						phoneNumberVerified: false,
					})
					.where(eq(schema.user.id, context.user.id))
					.returning(),
			);
		}),
	/** Presigned PUT for the caller's own `profile/<userId>` image. */
	profileImageUploadUrl: protectedProcedure
		.input(z.object({ contentType: ProfileImageContentTypeZod }))
		.handler(async ({ input, context }) => ({
			url: await tryAPI(
				"aws-s3-presign-profile-image-upload",
				createProfileImageUploadURL({
					userId: context.user.id,
					contentType: input.contentType,
				}),
			),
		})),
	/** Point `user.image` at the uploaded picture once the PUT has finished. */
	saveProfileImage: protectedProcedure.handler(async ({ context }) => {
		const uploaded = await tryAPI(
			"aws-s3-head-profile-image",
			hasProfileImage(context.user.id),
		);
		if (!uploaded)
			throw getError("NOT_FOUND", "Profile image not uploaded yet");

		const image = getProfileImageUrl(context.user.id, Date.now());
		await tryAPI(
			"db-common-save-profile-image",
			db
				.update(schema.user)
				.set({ image })
				.where(eq(schema.user.id, context.user.id)),
		);

		return { image };
	}),
	getLanguages: publicProcedure.handler(() => Languages),
	getCountries: publicProcedure.handler(() => Countries),
	getCurrencies: publicProcedure.handler(() => Currencies),
	monitoring: {
		metrics: getRolesProcedure(["admin"])
			.input(z.object({ range: MonitoringRangeZod.default("1h") }))
			.handler(({ input }) =>
				tryAPI("aws-cloudwatch-metrics", getMonitoringMetrics(input.range)),
			),
		logs: getRolesProcedure(["admin"])
			.input(
				z.object({
					target: LambdaTargetZod.default("next"),
					range: MonitoringRangeZod.default("1h"),
					onlyErrors: z.boolean().default(true),
					search: z.string().optional(),
				}),
			)
			.handler(({ input }) =>
				tryAPI("aws-cloudwatch-logs", getLambdaLogs(input)),
			),
		traffic: getRolesProcedure(["admin"])
			.input(z.object({ range: MonitoringRangeZod.default("1h") }))
			.handler(({ input }) =>
				tryAPI("aws-cloudwatch-traffic", getPathTraffic(input.range)),
			),
	},
};
