import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN =
	"https://47e5f19db0bb93f5cc765c303dc19519@crashyard.finquo.workers.dev/1";

Sentry.init({
	dsn: SENTRY_DSN,
	tracesSampleRate: 1.0,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
