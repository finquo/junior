import { createSchemaFactory } from "drizzle-orm/zod";
import { CountryZod, CurrencyZod, LocaleZod, PhoneNumberZod } from "utils";
import z, { type ZodObject, type ZodRawShape, type ZodString } from "zod";
import { roleEnumZod } from "@/auth/permissions";
import {
	addressZod,
	availabilityZod,
	experienceZod,
	intervalHourZod,
	lessonReportSchema,
	meetingSummarySchema,
	noteZod,
	quizZod,
	StudentLessonRescheduleZod,
	schoolingZod,
	slotParticipantZod,
} from "@/config";
import * as schema from "./schema/index";

const { createInsertSchema, createSelectSchema, createUpdateSchema } =
	createSchemaFactory({
		coerce: {
			date: true,
		},
	});

// User
export const SelectUserSchema = createSelectSchema(schema.user);
export const InsertUserSchema = createInsertSchema(schema.user).safeExtend({
	role: roleEnumZod,
	phoneNumber: PhoneNumberZod.nullable().optional(),
});
export const UpdateUserSchema = createUpdateSchema(schema.user).safeExtend({
	role: roleEnumZod.optional(),
	phoneNumber: PhoneNumberZod.optional(),
});

// Teacher
export const InsertTeacherSchema = createInsertSchema(
	schema.teacher,
).safeExtend({
	languages: LocaleZod.array().optional(),
	availability: availabilityZod.nullable().optional(),
	experiences: experienceZod.array().optional(),
});
export const SelectTeacherSchema = createSelectSchema(
	schema.teacher,
).safeExtend({
	languages: LocaleZod.array(),
	availability: availabilityZod.nullable(),
	experiences: experienceZod.array(),
});
export const UpdateTeacherSchema = createUpdateSchema(
	schema.teacher,
).safeExtend({
	languages: LocaleZod.array().optional(),
	availability: availabilityZod.optional(),
	experiences: experienceZod.array().optional(),
});

// Student
export const InsertStudentSchema = createInsertSchema(
	schema.student,
).safeExtend({
	schooling: schoolingZod.optional(),
	languages: LocaleZod.array().optional(),
	program: z.string().nullable().optional(),
	notes: noteZod.array().optional(),
	address: addressZod.nullable().optional(),
	currentAddress: addressZod.nullable().optional(),
	country: CountryZod.nullable().optional(),
	currency: CurrencyZod.nullable().optional(),
	rescheduled: StudentLessonRescheduleZod.array().optional(),
});
export const SelectStudentSchema = createSelectSchema(
	schema.student,
).safeExtend({
	schooling: schoolingZod.nullable(),
	languages: LocaleZod.array(),
	program: z.string().nullable(),
	notes: noteZod.array(),
	address: addressZod.nullable(),
	currentAddress: addressZod.nullable(),
	country: CountryZod.nullable(),
	currency: CurrencyZod.nullable(),
	rescheduled: StudentLessonRescheduleZod.array(),
});
export const UpdateStudentSchema = createUpdateSchema(
	schema.student,
).safeExtend({
	schooling: schoolingZod.nullable().optional(),
	languages: LocaleZod.array().optional(),
	program: z.string().nullable().optional(),
	notes: noteZod.array().optional(),
	address: addressZod.nullable().optional(),
	currentAddress: addressZod.nullable().optional(),
	country: CountryZod.nullable().optional(),
	currency: CurrencyZod.nullable().optional(),
	rescheduled: StudentLessonRescheduleZod.array().optional(),
});

// Program
const priceZod = z.partialRecord(CurrencyZod, z.number());
export const SelectProgramSchema = createSelectSchema(
	schema.program,
).safeExtend({
	price: priceZod,
});
export const InsertProgramSchema = createInsertSchema(
	schema.program,
).safeExtend({
	price: priceZod,
});
export const UpdateProgramSchema = createUpdateSchema(
	schema.program,
).safeExtend({
	price: priceZod,
});

// Course
const complimentaryZod = z.partialRecord(LocaleZod, z.string());
export const SelectCourseSchema = createSelectSchema(schema.course).safeExtend({
	language: LocaleZod,
	price: priceZod,
	anchorPrice: priceZod,
	complimentary: complimentaryZod,
	quiz: quizZod.array().nullable(),
	modules: z.string().array(),
});
export const InsertCourseSchema = createInsertSchema(schema.course).safeExtend({
	language: LocaleZod,
	price: priceZod,
	anchorPrice: priceZod.optional(),
	complimentary: complimentaryZod.optional(),
	quiz: quizZod.array().nullable().optional(),
	modules: z.string().array().optional(),
});
export const UpdateCourseSchema = createUpdateSchema(schema.course).safeExtend({
	language: LocaleZod.optional(),
	price: priceZod.optional(),
	anchorPrice: priceZod.optional(),
	complimentary: complimentaryZod.optional(),
	quiz: quizZod.array().nullable().optional(),
	modules: z.string().array().optional(),
});

export const SelectModuleSchema = createSelectSchema(schema.module).safeExtend({
	quiz: quizZod.array().nullable(),
	videos: z.string().array(),
});
export const InsertModuleSchema = createInsertSchema(schema.module).safeExtend({
	quiz: quizZod.array().nullable().optional(),
	videos: z.string().array().optional(),
});
export const UpdateModuleSchema = createUpdateSchema(schema.module).safeExtend({
	quiz: quizZod.array().nullable().optional(),
	videos: z.string().array().optional(),
});

const videoTryAtZod = z.number().int().min(0);
export const SelectVideoSchema = createSelectSchema(schema.video).safeExtend({
	tryAt: videoTryAtZod.nullable(),
});
export const InsertVideoSchema = createInsertSchema(schema.video).safeExtend({
	tryAt: videoTryAtZod.nullable().optional(),
});
export const UpdateVideoSchema = createUpdateSchema(schema.video).safeExtend({
	tryAt: videoTryAtZod.nullable().optional(),
});

export const SelectStudentCourseSchema = createSelectSchema(
	schema.studentCourse,
);
export const InsertStudentCourseSchema = createInsertSchema(
	schema.studentCourse,
);
export const UpdateStudentCourseSchema = createUpdateSchema(
	schema.studentCourse,
);

// Slot
export const SelectSlotSchema = createSelectSchema(schema.slot).safeExtend({
	participants: slotParticipantZod.array(),
	summary: meetingSummarySchema.nullable(),
});
export const InsertSlotSchema = createInsertSchema(schema.slot)
	.omit({
		participants: true,
		summary: true,
	})
	.extend({ meetingLink: z.url().nullish() });
export const UpdateSlotSchema = createUpdateSchema(schema.slot)
	.omit({
		participants: true,
		summary: true,
	})
	.extend({ meetingLink: z.url().nullish() });

// Lesson
export const SelectLessonSchema = createSelectSchema(schema.lesson)
	.omit({ period: true })
	.safeExtend({
		language: LocaleZod,
		quiz: quizZod.array(),
		report: lessonReportSchema.nullable(),
		period: intervalHourZod,
	});
export const InsertLessonSchema = createInsertSchema(schema.lesson)
	.omit({ period: true })
	.safeExtend({
		language: LocaleZod,
		quiz: quizZod.array().optional(),
		report: lessonReportSchema.nullable().optional(),
		period: intervalHourZod.optional(),
	});
export const UpdateLessonSchema = createUpdateSchema(schema.lesson)
	.omit({ period: true })
	.safeExtend({
		language: LocaleZod.optional(),
		quiz: quizZod.array().optional(),
		report: lessonReportSchema.nullable().optional(),
		period: intervalHourZod.optional(),
	});

// Material
export const OrderStatusZod = z.enum(schema.orderStatusEnum.enumValues);
export const SelectMaterialSchema = createSelectSchema(
	schema.material,
).safeExtend({
	order: OrderStatusZod,
	lessons: z.string().array(),
	shippingAddress: addressZod,
});
export const InsertMaterialSchema = createInsertSchema(
	schema.material,
).safeExtend({
	order: OrderStatusZod.optional(),
	lessons: z.string().array().optional(),
	shippingAddress: addressZod,
});
export const UpdateMaterialSchema = createUpdateSchema(
	schema.material,
).safeExtend({
	order: OrderStatusZod.optional(),
	lessons: z.string().array().optional(),
	shippingAddress: addressZod.optional(),
});

// Payment
export const SelectPaymentSchema = createSelectSchema(schema.programPayment);
export const InsertPaymentSchema = createInsertSchema(schema.programPayment);
export const SelectPurchaseOrderSchema = createSelectSchema(
	schema.purchaseOrder,
);

// Feedback
export const FeedbackTypeZod = z.enum(schema.feedbackTypes);
export const FeedbackStatusZod = z.enum(schema.feedbackStatuses);
export const SelectFeedbackSchema = createSelectSchema(schema.feedback);
export const InsertFeedbackSchema = createInsertSchema(
	schema.feedback,
).safeExtend({
	content: z.string().min(1).max(2000),
	type: FeedbackTypeZod,
	ref: z
		.string()
		.regex(/^[a-z_]+:[^:]+$/)
		.nullish(),
	userId: z.string().nullable().optional(),
});

const updateZod = <T extends ZodObject<{ id: ZodString } & ZodRawShape>>(
	schema: T,
) =>
	schema
		.pick({
			id: true,
		})
		.extend({
			data: schema
				.omit({
					id: true,
				})
				.partial(),
		});
