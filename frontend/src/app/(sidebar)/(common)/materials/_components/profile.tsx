"use client";

import { PenIcon } from "lucide-react";
import { ProfileTable } from "@/components/custom/profile-table";
import { ProfileCard, StudentProfile } from "@/components/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { DrawerTrigger } from "@/components/ui/drawer";
import { useAuth } from "@/hooks/auth";
import { useHasRole } from "@/hooks/role";
import type { API_Returns } from "@/lib/api";
import { snakeToTitleCase } from "@/lib/utils";
import { LessonProfile } from "../../lessons/_components/profile";
import { EditMaterialDrawer } from "./edit-drawer";
import { MaterialTrackingId } from "./tracking-id";

type MaterialData = NonNullable<API_Returns["core"]["material"]["get"]>;

export function MaterialProfile({ data }: { data: MaterialData }) {
	const isAdmin = useHasRole("admin");
	const { data: user } = useAuth();
	const canEdit = isAdmin || data.schedulerId === user?.id;

	const profileData = {
		order: data.order,
		tracking_id: data.trackingId,
		scheduler: data.scheduler?.user?.name,
		created_at: data.createdAt,
		updated_at: data.updatedAt,
	};
	const addressData = {
		street_line_1: data.shippingAddress.line1,
		street_line_2: data.shippingAddress.line2,
		city: data.shippingAddress.city,
		state: data.shippingAddress.state,
		postal_code: data.shippingAddress.postalCode,
		country: data.shippingAddress.country,
	};

	return (
		<>
			<Card>
				<CardHeader>
					<CardTitle>{data.name}</CardTitle>
					<CardDescription>{data.id}</CardDescription>
					<CardAction>
						{canEdit && (
							<EditMaterialDrawer material={data}>
								<DrawerTrigger asChild>
									<Button variant="outline" size="sm">
										<PenIcon />
										Edit
									</Button>
								</DrawerTrigger>
							</EditMaterialDrawer>
						)}
					</CardAction>
				</CardHeader>
				<CardContent>
					<ProfileTable
						data={profileData}
						override={{
							order: (order) => (
								<Badge variant="outline">{snakeToTitleCase(order)}</Badge>
							),
							tracking_id: (trackingId) => (
								<MaterialTrackingId trackingId={trackingId} />
							),
						}}
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Shipping Address</CardTitle>
				</CardHeader>
				<CardContent>
					<ProfileTable data={addressData} />
				</CardContent>
			</Card>

			{data.student?.user && (
				<ProfileCard user={data.student.user} student={data.student} />
			)}
			{data.student && <StudentProfile student={data.student} />}

			{data.lessonList.map((lesson) => (
				<LessonProfile key={lesson.id} data={lesson} />
			))}
		</>
	);
}
