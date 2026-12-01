"use client";

import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/auth";

export function StudentNavUser() {
	const { data: user } = useAuth();

	if (!user) return null;

	const fallback = user.name.trim().charAt(0).toUpperCase() || "U";

	return (
		<Button
			asChild
			size={"lg"}
			className="h-13 rounded-4xl border-3 border-background/70 p-2"
		>
			<Link href="/student/profile" aria-label="Profile">
				<Avatar>
					<AvatarImage src={user.image} alt={user.name} />
					<AvatarFallback>{fallback}</AvatarFallback>
				</Avatar>
				<span className="me-2 hidden md:block">{user.name}</span>
			</Link>
		</Button>
	);
}
