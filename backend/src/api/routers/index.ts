import { openapi } from "@orpc/openapi";
import { protectedProcedure, publicProcedure } from "../procedure";
import { adminRouter as admin } from "./admin";
import { chatRouter as chat } from "./chat";
import { commonRouter as common } from "./common";
import { couponRouter as couponCore } from "./core/coupon";
import { courseRouter as courseCore } from "./core/course";
import { lessonRouter as lessonCore } from "./core/lesson";
import { moduleRouter as moduleCore } from "./core/module";
import { paymentRouter as paymentCore } from "./core/payment";
import { programRouter as programCore } from "./core/program";
import { purchaseOrderRouter as purchaseOrderCore } from "./core/purchase-order";
import { quizRouter as quizCore } from "./core/quiz";
import { schedulerRouter as schedulerCore } from "./core/scheduler";
import { selfRouter as selfCore } from "./core/self";
import { slotRouter as slotCore } from "./core/slot";
import { studentRouter as studentCore } from "./core/student";
import { teacherRouter as teacherCore } from "./core/teacher";
import { userRouter as userCore } from "./core/user";
import { videoRouter as videoCore } from "./core/video";
import { courseRouter as course } from "./course";
import { customPaymentRouter as customPayment } from "./custom-payment";
import { dashboardRouter as dashboard } from "./dashboard";
import { feedbackRouter as feedback } from "./feedback";
import { materialRouter as materialCore } from "./material";
import { mediaRouter as media } from "./media";
import { meetingRouter as meeting } from "./meeting";
import { monitoringRouter as monitoring } from "./monitoring";
import { schedulerRouter as scheduler } from "./scheduler";
import { sidebarRouter as sidebar } from "./sidebar";
import { streamRouter as stream } from "./stream";
import { studentRouter as student } from "./student";
import { teacherRouter as teacher } from "./teacher";

export const appRouter = {
	health: publicProcedure.meta(openapi({ method: "GET" })).handler(() => "OK"),
	private: protectedProcedure
		.meta(openapi({ method: "GET" }))
		.handler(({ context: c }) => c.user),
	sidebar,
	admin,
	dashboard,
	scheduler,
	teacher,
	student,
	chat,
	common,
	meeting,
	media,
	stream,
	feedback,
	course,
	customPayment,
	monitoring,
	core: {
		course: courseCore,
		purchaseOrder: purchaseOrderCore,
		coupon: couponCore,
		lesson: lessonCore,
		material: materialCore,
		module: moduleCore,
		payment: paymentCore,
		program: programCore,
		quiz: quizCore,
		scheduler: schedulerCore,
		self: selfCore,
		slot: slotCore,
		student: studentCore,
		teacher: teacherCore,
		user: userCore,
		video: videoCore,
	},
};
