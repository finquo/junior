"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { FileTextIcon } from "lucide-react";
import Link from "next/link";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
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
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { snakeToTitleCase } from "@/lib/utils";

type SlotRecord = API_Returns["core"]["student"]["getSlots"][number];
type PipelineRecord = API_Returns["media"]["library"]["studentStatus"][number];

type Row = SlotRecord & { pipeline?: PipelineRecord };

const statusVariantMap: Record<
	string,
	"info" | "success" | "warning" | "destructive" | "secondary"
> = {
	scheduled: "info",
	started: "success",
	rescheduled: "warning",
	request_reschedule: "destructive",
	attended: "secondary",
};

const stageOptions = [
	{ label: "No media", value: "none" },
	{ label: "Video", value: "video" },
	{ label: "Audio", value: "audio" },
	{ label: "Chunked", value: "chunked" },
	{ label: "Transcribed", value: "transcribed" },
	{ label: "Summarized", value: "summarized" },
];

const columnHelper = createColumnHelper<DataTableFeatures, Row>();

const columns: ColumnDef<DataTableFeatures, Row>[] = columnHelper.columns([
	columnHelper.accessor("startTime", {
		id: "startTime",
		header: ({ column }) => (
			<DataTableColumnHeader column={column} label="Date" />
		),
		enableSorting: true,
		cell: ({ getValue }) => new Date(getValue()).toLocaleDateString(),
	}),
	columnHelper.accessor("status", {
		id: "status",
		header: ({ column }) => (
			<DataTableColumnHeader column={column} label="Slot Status" />
		),
		enableSorting: true,
		cell: ({ row, getValue }) => {
			const status = getValue();
			return (
				<Link href={`/slots/${row.original.id}` as "/"}>
					<Badge variant={statusVariantMap[status] ?? "secondary"}>
						{snakeToTitleCase(status)}
					</Badge>
				</Link>
			);
		},
	}),
	columnHelper.accessor((row) => row.pipeline?.stage, {
		id: "stage",
		header: ({ column }) => (
			<DataTableColumnHeader column={column} label="Pipeline" />
		),
		enableColumnFilter: true,
		enableSorting: true,
		meta: {
			label: "Pipeline",
			variant: "multiSelect",
			options: stageOptions,
		},
		cell: ({ getValue }) => {
			const stage = getValue();
			if (!stage) return null;
			return (
				<Badge variant={stage === "summarized" ? "success" : "outline"}>
					{stageOptions.find((option) => option.value === stage)?.label}
				</Badge>
			);
		},
	}),
	columnHelper.display({
		id: "pdf",
		header: "Report PDF",
		enableSorting: false,
		enableHiding: false,
		cell: ({ row }) => {
			if (!row.original.pipeline?.hasReport) return null;
			return (
				<Button variant="link" asChild>
					<a
						href={`/analytics/slots/${row.original.id}`}
						target="_blank"
						rel="noreferrer"
					>
						<FileTextIcon />
						View PDF
					</a>
				</Button>
			);
		},
	}),
]);

export function StudentPipeline({ studentId }: { studentId: string }) {
	const slots = useQuery(
		api.core.student.getSlots.queryOptions({ input: { id: studentId } }),
	);
	const pipelines = useQuery(
		api.media.library.studentStatus.queryOptions({ input: { id: studentId } }),
	);

	const data: Row[] = (slots.data ?? []).map((slot) => ({
		...slot,
		pipeline: pipelines.data?.find((item) => item.slotId === slot.id),
	}));

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "startTime", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
		},
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Pipeline</FrameTitle>
				<FrameDescription>
					Slot status, media pipeline stage and report PDF for each session.
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{(slots.isPending || pipelines.isPending) && (
							<Button variant="outline" size="icon-sm" disabled>
								<Spinner />
							</Button>
						)}
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<DataTable table={table}>
					<DataTableToolbar table={table} />
				</DataTable>
			</FramePanel>
		</Frame>
	);
}
