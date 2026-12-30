"use client";

import { useQuery } from "@tanstack/react-query";
import { getCouponAssetFileName } from "backend/config";
import { format } from "date-fns";
import {
	FileIcon,
	GraduationCapIcon,
	LayersIcon,
	PenIcon,
	ReceiptIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProfileTable } from "@/components/custom/profile-table";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/hooks/api";
import { formatBytes } from "@/hooks/use-file-upload";
import { OrdersChart } from "../_components/orders-chart";
import { OrdersTable } from "../_components/orders-table";
import { StudentsTable } from "../_components/students-table";

export default function Page() {
	const { id } = useParams<{ id: string }>();
	const { data: coupon, isPending: couponPending } = useQuery(
		api.core.coupon.get.queryOptions({ input: { id } }),
	);
	const { data: usage, isPending: usagePending } = useQuery(
		api.core.coupon.usage.queryOptions({ input: { id } }),
	);

	if (couponPending || !coupon)
		return (
			<Frame>
				<FramePanel>
					<Spinner />
				</FramePanel>
			</Frame>
		);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle className="font-mono">{coupon.code}</FrameTitle>
				<FrameDescription>{coupon.title ?? "No title"}</FrameDescription>
				<FrameActions>
					<Button asChild size="sm" variant="outline">
						<Link href={`/coupons/${id}/edit` as "/"}>
							<PenIcon />
							Edit
						</Link>
					</Button>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<Tabs defaultValue="overview">
					<TabsList>
						<TabsTrigger value="overview">
							<LayersIcon />
							Overview
						</TabsTrigger>
						<TabsTrigger value="files">
							<FileIcon />
							Files
						</TabsTrigger>
						<TabsTrigger value="purchases">
							<ReceiptIcon />
							Purchases
						</TabsTrigger>
						<TabsTrigger value="students">
							<GraduationCapIcon />
							Students
						</TabsTrigger>
					</TabsList>

					<TabsContent value="overview" className="flex flex-col gap-4">
						<ProfileTable
							data={{
								id: coupon.id,
								code: coupon.code,
								percentage: coupon.percentage,
								active: coupon.active,
								title: coupon.title,
								description: coupon.description,
								usedCount: coupon.usedCount,
								maxUses: coupon.maxUses,
								maxUsesPerUser: coupon.maxUsesPerUser,
								expiresAt: coupon.expiresAt,
								createdAt: coupon.createdAt,
								updatedAt: coupon.updatedAt,
							}}
							override={{
								code: (code) => <span className="font-mono">{code}</span>,
								percentage: (percentage) => `${percentage}% off`,
								active: (active) => (
									<Badge variant={active ? "default" : "secondary"}>
										{active ? "Active" : "Off"}
									</Badge>
								),
								maxUses: (maxUses) => maxUses ?? "Unlimited",
								maxUsesPerUser: (max) => max ?? "Unlimited",
								expiresAt: (expiresAt) =>
									expiresAt ? format(expiresAt, "MMM d, yyyy h:mm a") : "Never",
							}}
						/>
					</TabsContent>

					<TabsContent value="files" className="flex flex-col gap-4">
						{coupon.assets.length === 0 ? (
							<Empty>
								<EmptyTitle>No files</EmptyTitle>
								<EmptyDescription>
									This coupon only gives a discount.
								</EmptyDescription>
							</Empty>
						) : (
							<ItemGroup>
								{coupon.assets.map((asset) => (
									<Item key={asset.key} variant="muted">
										<ItemMedia variant="icon">
											<FileIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{asset.title}</ItemTitle>
											<ItemDescription>
												{asset.description ? `${asset.description} · ` : ""}
												{getCouponAssetFileName(asset)} ·{" "}
												{formatBytes(asset.size)}
											</ItemDescription>
										</ItemContent>
									</Item>
								))}
							</ItemGroup>
						)}
					</TabsContent>

					<TabsContent value="purchases" className="flex flex-col gap-4">
						{usagePending ? (
							<Spinner />
						) : (
							<>
								<OrdersChart orders={usage?.orders ?? []} />
								<OrdersTable orders={usage?.orders ?? []} />
							</>
						)}
					</TabsContent>

					<TabsContent value="students" className="flex flex-col gap-4">
						{usagePending ? (
							<Spinner />
						) : (
							<StudentsTable students={usage?.students ?? []} />
						)}
					</TabsContent>
				</Tabs>
			</FramePanel>
		</Frame>
	);
}
