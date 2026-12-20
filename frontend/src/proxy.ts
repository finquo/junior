import { type NextRequest, NextResponse } from "next/server";

const ID_SEGMENT = /^(\d+|[0-9a-f-]{16,}|[A-Za-z0-9_-]{16,})$/;

function normalizePath(pathname: string) {
	const segments = pathname
		.split("/")
		.filter(Boolean)
		.map((segment) => (ID_SEGMENT.test(segment) ? "[id]" : segment));
	return `/${segments.join("/")}`;
}

export function proxy(request: NextRequest) {
	console.log(
		JSON.stringify({
			traffic: 1,
			path: normalizePath(request.nextUrl.pathname),
			method: request.method,
		}),
	);

	return NextResponse.next();
}

export const config = {
	matcher: [
		"/((?!_next/static|_next/image|favicon\\.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)",
	],
};
