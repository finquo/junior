"use client";

import { Button } from "design/ui/button";
import {
	Card,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { SidebarInset, SidebarProvider } from "design/ui/sidebar";
import { Toaster } from "design/ui/toast";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/auth";
import { Container } from "../_components/container";
import { Loader } from "../_components/loader";
import {
	StudentBottomNav,
	StudentHeader,
	StudentSidebar,
} from "../_components/nav";

function AuthError({
	title,
	description,
}: {
	title: string;
	description: string;
}) {
	const pathname = usePathname();
	const loginHref = `/login?redirect_to=${encodeURIComponent(pathname)}`;

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardFooter className="justify-end gap-3">
				<Button
					variant="neutral"
					render={<Link href="/" />}
					nativeButton={false}
				>
					Go to Home
				</Button>
				<Button render={<Link href={loginHref as "/"} />} nativeButton={false}>
					Go to Login
				</Button>
			</CardFooter>
		</Card>
	);
}

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const { data, isPending } = useAuth();

	if (isPending) return <Loader />;

	if (!data)
		return (
			<Container center>
				<AuthError
					title="Not Authenticated"
					description="Please login to access this page."
				/>
			</Container>
		);

	if (data.role !== "student")
		return (
			<Container center>
				<AuthError
					title="Not Authorized"
					description="Please login as a student to access this page."
				/>
			</Container>
		);

	return (
		<Toaster>
			<SidebarProvider>
				<StudentSidebar />
				<SidebarInset className="min-w-0 bg-background font-base">
					<StudentHeader />
					<Container className="pb-24 md:pb-6">{children}</Container>
					<StudentBottomNav />
				</SidebarInset>
			</SidebarProvider>
		</Toaster>
	);
}
