"use client";

import { useMutation } from "@tanstack/react-query";
import { PaymentMethodLabels } from "backend/config";
import { format } from "date-fns";
import {
	ArrowLeftIcon,
	BanknoteIcon,
	CircleAlertIcon,
	CircleCheckIcon,
	PenIcon,
	Trash2Icon,
	WalletIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sileo as toast } from "sileo";
import { getCurrencySymbol, getRelateTime } from "utils";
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
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { useHasRole } from "@/hooks/role";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";

type CoursePayment = NonNullable<
	API_Returns["core"]["coursePayment"]["get"]
>;

export function CoursePaymentDetail({ payment }: { payment: CoursePayment }) {
	const router = useRouter();
	const isAdmin = useHasRole("admin");

	const { mutate: removePayment, isPending: isRemoving } = useMutation(
		api.core.coursePayment.remove.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.coursePayment.list.queryKey({ input: {} }),
					api.core.coursePayment.enrollments.queryKey({
						input: { studentId: payment.studentId },
					}),
				]);
				toast.success({
					title: "Payment removed and course balance restored",
				});
				router.push("/courses/payments" as "/");
			},
			onError: (error) => {
				toast.error({
					title: error.message || "Failed to remove payment",
				});
			},
		}),
	);

	const symbol = getCurrencySymbol(payment.currency);
	const paidAt = payment.paidAt
		? format(new Date(payment.paidAt), "PPP")
		: "Not recorded";
	const remaining = payment.enrollment?.remaining ?? 0;
	const paid = remaining <= 0;
	const studentName = <FetchUser id={payment.studentId}>{(user) => user.name}</FetchUser>;

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Course Payment</FrameTitle>
				<FrameDescription>
					Offline payment recorded for a student course
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isRemoving && (
							<Button variant="outline" size="icon" disabled>
								<Spinner />
							</Button>
						)}
						<Button asChild variant="outline">
							<Link href={"/courses/payments" as "/"}>
								<ArrowLeftIcon />
								List
							</Link>
						</Button>
						{isAdmin && (
							<Button asChild>
								<Link href={`/courses/payments/${payment.id}/edit` as "/"}>
									<PenIcon />
									Edit
								</Link>
							</Button>
						)}
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>

			<FramePanel>
				<FrameHeader>
					<FrameTitle>Payment Details</FrameTitle>
					<FrameDescription>Recorded payment information</FrameDescription>
				</FrameHeader>
				<ItemGroup>
					<Item variant="outline">
						<ItemMedia variant="icon">
							<BanknoteIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Amount</ItemTitle>
							<ItemDescription>
								{symbol}
								{payment.amount.toLocaleString()} for{" "}
								<CourseLink id={payment.course} />
							</ItemDescription>
						</ItemContent>
					</Item>

					<Item variant="outline">
						<ItemMedia variant="icon">
							<WalletIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Method</ItemTitle>
							<ItemDescription>
								{PaymentMethodLabels[payment.paymentMethod]}
							</ItemDescription>
						</ItemContent>
					</Item>

					<Item variant="outline">
						<ItemMedia variant="icon">
							<CircleCheckIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Paid On</ItemTitle>
							<ItemDescription>{paidAt}</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Badge>
								{payment.currency} ·{" "}
								{getRelateTime(new Date(payment.createdAt))}
							</Badge>
						</ItemActions>
					</Item>

					<Item variant="outline">
						<ItemMedia variant="icon">
							<CircleAlertIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Transaction</ItemTitle>
							<ItemDescription>
								{payment.transactionId ?? "No transaction reference"}
							</ItemDescription>
						</ItemContent>
						{payment.transactionId && (
							<ItemActions>
								<CopyButton
									text={() => payment.transactionId ?? ""}
									label="Transaction ID"
								/>
							</ItemActions>
						)}
					</Item>
				</ItemGroup>
			</FramePanel>

			<FramePanel>
				<FrameHeader>
					<FrameTitle>Student</FrameTitle>
					<FrameDescription>
						The course fees this payment counts against
					</FrameDescription>
				</FrameHeader>
				<ItemGroup>
					<Item variant="outline">
						<ItemContent>
							<ItemTitle>
								<Button variant="link" asChild>
									<Link href={`/students/${payment.studentId}` as "/"}>
										{studentName}
									</Link>
								</Button>
							</ItemTitle>
							<ItemDescription>
								{symbol}
								{remaining.toLocaleString()} remaining
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Badge variant={paid ? "success" : "warning"}>
								{paid ? <CircleCheckIcon /> : <CircleAlertIcon />}
								{paid ? "Fully Paid" : "Pending"}
							</Badge>
						</ItemActions>
					</Item>
				</ItemGroup>
			</FramePanel>

			{isAdmin && (
				<FramePanel>
					<FrameHeader>
						<FrameTitle>Remove</FrameTitle>
						<FrameDescription>
							Deleting a payment restores the course's remaining balance
						</FrameDescription>
					</FrameHeader>
					<Button
						variant="destructive"
						onClick={() => removePayment({ id: payment.id })}
						disabled={isRemoving}
					>
						<Trash2Icon />
						Delete Payment
					</Button>
				</FramePanel>
			)}
		</Frame>
	);
}
