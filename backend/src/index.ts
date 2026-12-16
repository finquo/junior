import { OpenAPIGenerator } from "@orpc/openapi";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferenceHandlerPlugin } from "@orpc/openapi/plugins";
import { ORPCError, onError, ValidationError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { RPC_DEFAULT_ALLOW_METHODS } from "@orpc/server/standard";
import { ZodToJsonSchemaConverter } from "@orpc/zod";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import z from "zod";
import { appRouter } from "@/api";
import { createContext } from "./api/context";
import { getOrigin } from "./auth/origin";
import { cashfreeEventHandler } from "./cashfree/handler";
import { cashfreeWebhookMiddleware } from "./cashfree/webhook";
import { bot } from "./chat/whatsapp";
import { metaEventHandler, metaEventMiddleware } from "./meta/handler";
import { getProfileImageDownloadURL, hasProfileImage } from "./profile/bucket";
import { auth } from "./services";
import { courseVideoHlsFileKey, courseVideoSourceKey } from "./stream/paths";
import {
	getStreamExpiresIn,
	getStreamFileURL,
	getStreamPlaylist,
	hasStreamFile,
	signStreamPlaylist,
	streamContentType,
} from "./stream/serve";
import { verifyStreamToken } from "./stream/token";
import { zoomEventHandler } from "./zoom/handler";
import { zoomWebhookMiddleware } from "./zoom/webhook";

const app = new Hono({ strict: false }).basePath("/api");

app.use(logger());
app.use(
	"/*",
	cors({
		origin: getOrigin(),
		allowMethods: ["GET", "HEAD", "POST", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "Range"],
		exposeHeaders: ["Accept-Ranges", "Content-Length", "Content-Range"],
		credentials: true,
	}),
);

app.get("/", (c) => {
	return c.text("OK");
});

// Only playlists go through the server. Their segment lines are rewritten to
// presigned S3 links, so video bytes go straight from the bucket to the player.
app.on(["GET", "HEAD"], "/stream/:token/:videoId/hls/:file", async (c) => {
	const token = c.req.param("token");
	const videoId = c.req.param("videoId");
	const file = c.req.param("file");
	if (
		!videoId ||
		!/^[A-Za-z0-9_-]+$/.test(videoId) ||
		!file ||
		!/^[A-Za-z0-9._-]+\.m3u8$/.test(file) ||
		file.includes("..")
	) {
		return c.text("Invalid HLS playlist path", 400);
	}

	const stream = token ? await verifyStreamToken(token, videoId) : null;
	if (!stream) return c.text("Invalid or expired playback link", 401);

	const key = courseVideoHlsFileKey(videoId, file);
	const expiresIn = getStreamExpiresIn(stream.expiresAt);

	try {
		c.header("Content-Type", streamContentType(key));
		// Never cache a playlist longer than the links inside it stay valid.
		c.header("Cache-Control", `private, max-age=${expiresIn}`);

		if (c.req.method === "HEAD") {
			if (!(await hasStreamFile(key))) return c.notFound();
			return c.body(null, 200);
		}

		const playlist = await getStreamPlaylist(key);
		if (playlist === null) return c.notFound();

		return c.body(await signStreamPlaylist(playlist, videoId, expiresIn));
	} catch (error) {
		console.error(error);
		return c.text("Failed to load HLS playlist", 500);
	}
});

// The source MP4 redirects to a presigned S3 link. The browser then sends its
// range requests to S3 directly.
app.get("/stream/:token/:videoId", async (c) => {
	const token = c.req.param("token");
	const videoId = c.req.param("videoId");
	if (!videoId || !/^[A-Za-z0-9_-]+$/.test(videoId)) {
		return c.text("Invalid video id", 400);
	}

	const stream = token ? await verifyStreamToken(token, videoId) : null;
	if (!stream) return c.text("Invalid or expired playback link", 401);

	try {
		const url = await getStreamFileURL(
			courseVideoSourceKey(videoId),
			getStreamExpiresIn(stream.expiresAt),
		);
		c.header("Cache-Control", "no-store");
		return c.redirect(url, 302);
	} catch (error) {
		console.error(error);
		return c.text("Failed to sign video link", 500);
	}
});

// Profile pictures are private. `user.image` holds `/api/profile/<userId>?v=..`,
// which redirects signed-in users to a short-lived presigned S3 link.
app.get("/profile/:userId", async (c) => {
	const userId = c.req.param("userId");
	if (!userId || !/^[A-Za-z0-9_-]+$/.test(userId)) {
		return c.text("Invalid user id", 400);
	}

	const session = await auth.api.getSession({ headers: c.req.raw.headers });
	if (!session?.user) return c.text("Not signed in", 401);

	try {
		if (!(await hasProfileImage(userId))) return c.notFound();

		const expiresIn = 3600;
		c.header("Cache-Control", `private, max-age=${expiresIn - 60}`);
		return c.redirect(await getProfileImageDownloadURL(userId, expiresIn), 302);
	} catch (error) {
		console.error(error);
		return c.text("Failed to sign profile image link", 500);
	}
});

app.on(["POST", "GET"], "/auth/*", async (c) => {
	return auth.handler(c.req.raw);
});

app.post("/zoom/webhook", zoomWebhookMiddleware, zoomEventHandler);

app.post("/cashfree/webhook", cashfreeWebhookMiddleware, cashfreeEventHandler);

app.on(
	["POST", "GET"],
	"/meta/events/:event",
	metaEventMiddleware,
	metaEventHandler,
);

app.on(["POST", "GET"], "/whatsapp/webhook", async (c) =>
	bot.webhooks.whatsapp(c.req.raw),
);

const handler = new RPCHandler(appRouter, {
	allowMethods: ["GET", ...RPC_DEFAULT_ALLOW_METHODS],
	interceptors: [
		onError((error) => {
			if (
				error instanceof ORPCError &&
				error.cause instanceof ValidationError &&
				error.code === "BAD_REQUEST"
			) {
				const zodError = new z.ZodError(
					error.cause.issues as z.core.$ZodIssue[],
				);

				throw new ORPCError("INPUT_VALIDATION_FAILED", {
					message: zodError.issues.map((i) => i.message).join("\n"),
					data: z.flattenError(zodError),
					cause: error.cause,
				});
			}

			console.error(error);
		}),
	],
});

app.use("/*", async (c, next) => {
	const { matched, response } = await handler.handle(c.req.raw, {
		prefix: "/api",
		context: await createContext(c),
	});

	if (matched) return c.newResponse(response.body, response);

	await next();
});

app.use("/openapi/*", async (c, next) => {
	const generator = new OpenAPIGenerator({
		converters: [new ZodToJsonSchemaConverter()],
	});

	const openAPIHandler = new OpenAPIHandler(appRouter, {
		plugins: [
			new OpenAPIReferenceHandlerPlugin({
				spec: ({ request }) =>
					generator.generate(appRouter, {
						base: {
							info: {
								title: "Finquo App OpenAPI",
								version: "1.0.0",
							},
							servers: [
								{
									name: "Current",
									url: request.url,
								},
							],
						},
					}),
			}),
		],
	});
	const { matched, response } = await openAPIHandler.handle(c.req.raw, {
		prefix: "/api/openapi",
		context: await createContext(c),
	});

	if (matched) return c.newResponse(response.body, response);

	await next();
});

export default app;
