"use client";

import { useMutation } from "@tanstack/react-query";
import {
	ChevronDownIcon,
	FileTextIcon,
	LinkIcon,
	SendIcon,
} from "lucide-react";
import { Fragment } from "react";
import { sileo as toast } from "sileo";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { RenderWhenRole } from "@/hooks/role";

const RECIPIENTS = [
	{ key: "student", label: "Student" },
	{ key: "scheduler", label: "Scheduler" },
	{ key: "teacher", label: "Teacher" },
] as const;

export function SendReportMenu({
	id,
	source,
	disabled,
}: {
	id: string;
	source?: "chunks";
	disabled?: boolean;
}) {
	const sendLink = useMutation(
		api.media.sendSummary.mutationOptions({
			onSuccess: (_data, variables) => {
				toast.success({
					title: `Report link sent to ${variables.recipient}`,
				});
			},
			onError: (error) => {
				toast.error({ title: error.message });
			},
		}),
	);

	const sendPdf = useMutation(
		api.media.sendSummaryPdf.mutationOptions({
			onSuccess: (_data, variables) => {
				toast.success({
					title: `Summary PDF sent to ${variables.recipient}`,
				});
			},
			onError: (error) => {
				toast.error({ title: error.message });
			},
		}),
	);

	const isPending = sendLink.isPending || sendPdf.isPending;

	return (
		<RenderWhenRole role={["admin", "scheduler"]}>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="outline" size="sm" disabled={disabled || isPending}>
						{isPending ? <Spinner /> : <SendIcon />}
						Send Report
						<ChevronDownIcon />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					{RECIPIENTS.map((recipient, index) => (
						<Fragment key={recipient.key}>
							{index > 0 && <DropdownMenuSeparator />}
							<DropdownMenuLabel>{recipient.label}</DropdownMenuLabel>
							<DropdownMenuItem
								onSelect={() =>
									sendPdf.mutate({ id, source, recipient: recipient.key })
								}
							>
								<FileTextIcon />
								Send as PDF
							</DropdownMenuItem>
							<DropdownMenuItem
								onSelect={() =>
									sendLink.mutate({ id, source, recipient: recipient.key })
								}
							>
								<LinkIcon />
								Send the Link
							</DropdownMenuItem>
						</Fragment>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</RenderWhenRole>
	);
}
