"use client";

import { useMutation } from "@tanstack/react-query";
import { FileTextIcon } from "lucide-react";
import { sileo as toast } from "sileo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";

export function SendPdfButton({
	id,
	source,
	disabled,
}: {
	id: string;
	source?: "chunks";
	disabled?: boolean;
}) {
	const { mutate, isPending } = useMutation(
		api.media.sendSummaryPdf.mutationOptions({
			onSuccess: () => {
				toast.success({ title: "Summary PDF sent to student" });
			},
			onError: (error) => {
				toast.error({ title: error.message });
			},
		}),
	);

	return (
		<Button
			variant="outline"
			size="sm"
			disabled={disabled || isPending}
			onClick={() => mutate({ id, source })}
		>
			{isPending ? <Spinner /> : <FileTextIcon />}
			Send PDF to student
		</Button>
	);
}
