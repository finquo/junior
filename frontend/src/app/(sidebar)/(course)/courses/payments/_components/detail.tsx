"use client";

import { format } from "date-fns";
import {
	ArrowLeftIcon,
	BanknoteIcon,
	BookOpenIcon,
	UserIcon,
} from "lucide-react";
import Link from "next/link";
import { getCountryName, getCurrencySymbol, getRelateTime } from "utils";
import { CopyButton } from "@/components/copy";
import { CourseLink } from "@/components/course";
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
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import type { API_Returns } from "@/lib/api";

type PurchaseOrder = NonNullable<API_Returns["core"]["purchaseOrder"]["get"]>;

const statusVariant: Record<
	PurchaseOrder["status"],
	"default" | "secondary" | "destructive" | "outline"
> = {
	paid: "default",
	pending: "secondary",
	failed: "destructive",
	expired: "outline",
};

export function PurchaseOrderDetail({ order }: { order: PurchaseOrder }) {
	const symbol = getCurrencySymbol(order.currency);
	const paidAt = order.paidAt
		? format(new Date(order.paidAt), "PPP p")
		: "Not paid";

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Course Payment</FrameTitle>
				<FrameDescription>
					Purchase order and Cashfree payment details
				</FrameDescription>
				<FrameActions>
					<Button asChild variant="outline">
						<Link href={"/courses/payments" as "/"}>
							<ArrowLeftIcon />
							List
						</Link>
					</Button>
				</FrameActions>
			</FrameHeader>

			<FramePanel>
				<FrameHeader>
					<FrameTitle>Order Summary</FrameTitle>
					<FrameDescription>Amount and payment status</FrameDescription>
				</FrameHeader>
				<ItemGroup className="gap-4 p-4">
					<Item variant="outline">
						<ItemMedia variant="icon">
							<BanknoteIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>
								{symbol}
								{order.amount.toLocaleString()} {order.currency}
							</ItemTitle>
							<ItemDescription>
								Subtotal {symbol}
								{order.subtotal.toLocaleString()}
								{order.discount > 0
									? ` · Discount -${symbol}${order.discount.toLocaleString()}`
									: ""}
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Badge variant={statusVariant[order.status]}>
								{order.status.charAt(0).toUpperCase() + order.status.slice(1)}
							</Badge>
						</ItemActions>
					</Item>

					<Item variant="outline">
						<ItemContent>
							<ItemTitle>Paid On</ItemTitle>
							<ItemDescription>{paidAt}</ItemDescription>
						</ItemContent>
						<ItemActions>
							<span className="text-muted-foreground text-xs">
								Created {getRelateTime(new Date(order.createdAt))} ago
							</span>
						</ItemActions>
					</Item>

					{order.paymentGroup && (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Payment Method</ItemTitle>
								<ItemDescription>{order.paymentGroup}</ItemDescription>
							</ItemContent>
						</Item>
					)}

					{order.cfOrderId && (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Cashfree Order ID</ItemTitle>
								<ItemDescription>{order.cfOrderId}</ItemDescription>
							</ItemContent>
							<ItemActions>
								<CopyButton
									text={() => order.cfOrderId ?? ""}
									label="Cashfree Order ID"
									variant="ghost"
									size="sm"
								/>
							</ItemActions>
						</Item>
					)}

					{order.cfPaymentId && (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Cashfree Payment ID</ItemTitle>
								<ItemDescription>{order.cfPaymentId}</ItemDescription>
							</ItemContent>
							<ItemActions>
								<CopyButton
									text={() => order.cfPaymentId ?? ""}
									label="Cashfree Payment ID"
									variant="ghost"
									size="sm"
								/>
							</ItemActions>
						</Item>
					)}

					{order.bankReference && (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Bank Reference</ItemTitle>
								<ItemDescription>{order.bankReference}</ItemDescription>
							</ItemContent>
						</Item>
					)}
				</ItemGroup>
			</FramePanel>

			<FramePanel>
				<FrameHeader>
					<FrameTitle>Buyer</FrameTitle>
					<FrameDescription>
						Contact details submitted at checkout
					</FrameDescription>
				</FrameHeader>
				<ItemGroup className="gap-4 p-4">
					<Item variant="outline">
						<ItemMedia variant="icon">
							<UserIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{order.name}</ItemTitle>
							<ItemDescription>
								{order.email} · {order.phoneNumber} ·{" "}
								{order.country && getCountryName(order.country)}
							</ItemDescription>
						</ItemContent>
					</Item>
				</ItemGroup>
			</FramePanel>

			<FramePanel>
				<FrameHeader>
					<FrameTitle>Courses</FrameTitle>
					<FrameDescription>
						{order.courses.length > 0
							? "Enrolled student courses"
							: "Courses included in this order"}
					</FrameDescription>
				</FrameHeader>
				<ItemGroup className="gap-4 p-4">
					{order.courses.length > 0
						? order.courses.map((enrollment) => (
								<Item key={enrollment.id} variant="outline">
									<ItemMedia variant="icon">
										<BookOpenIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>
											<CourseLink id={enrollment.courseId} />
										</ItemTitle>
										<ItemDescription>
											Student:{" "}
											<Link
												href={`/students/${enrollment.studentId}` as "/"}
												className="underline-offset-4 hover:underline"
											>
												{enrollment.student?.user?.name ?? enrollment.studentId}
											</Link>
										</ItemDescription>
									</ItemContent>
									<ItemActions>
										{symbol}
										{enrollment.amount.toLocaleString()}
									</ItemActions>
								</Item>
							))
						: order.items.map((item) => (
								<Item key={`${item.type}:${item.id}`} variant="outline">
									<ItemMedia variant="icon">
										<BookOpenIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>
											{item.type === "course" ? (
												<CourseLink id={item.id} />
											) : (
												item.id
											)}
										</ItemTitle>
									</ItemContent>
									<ItemActions>
										{symbol}
										{item.amount.toLocaleString()}
									</ItemActions>
								</Item>
							))}
				</ItemGroup>
			</FramePanel>
		</Frame>
	);
}
