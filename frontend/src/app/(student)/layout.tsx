import "design/globals.css";

/**
 * Loads the neo kit for every (student) route. The student auth gate and
 * shell live in `student/layout.tsx`, so `/login` sits outside them.
 */
export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return children;
}
