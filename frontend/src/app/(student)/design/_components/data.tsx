"use client";

import { getUtcDay } from "backend/config";
import { format, parseISO } from "date-fns";
import {
	CalendarHeatmap,
	CalendarHeatmapBlock,
	CalendarHeatmapBody,
	CalendarHeatmapFooter,
	CalendarHeatmapLegend,
	CalendarHeatmapStat,
} from "design/heatmap/calendar-heatmap";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "design/ui/breadcrumb";
import { Calendar } from "design/ui/calendar";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import {
	Pagination,
	PaginationContent,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from "design/ui/pagination";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "design/ui/table";
import { BookOpenIcon, InboxIcon } from "lucide-react";
import { Section } from "./section";

const SCORES = [
	{ name: "Saving 101", score: "9/10", stars: 3 },
	{ name: "Budgeting", score: "7/10", stars: 2 },
	{ name: "Spending smart", score: "10/10", stars: 3 },
];

const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const start = new Date(
	Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 2, 1),
);
const end = new Date(
	Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0),
);
const HEATMAP_DATA = Array.from(
	{ length: Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1 },
	(_, index) => {
		const date = new Date(start);
		date.setUTCDate(start.getUTCDate() + index);
		return {
			date: getUtcDay(date),
			value: date > today ? 0 : (index * 7) % 6,
		};
	},
);

const ITEM_VARIANTS = [
	"default",
	"main",
	"amber",
	"violet",
	"orange",
	"teal",
] as const;

export function Data() {
	return (
		<>
			<Section title="Data">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="#">Courses</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>Saving 101</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Quiz</TableHead>
							<TableHead>Score</TableHead>
							<TableHead>Stars</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{SCORES.map((row) => (
							<TableRow key={row.name}>
								<TableCell>{row.name}</TableCell>
								<TableCell>{row.score}</TableCell>
								<TableCell>{"★".repeat(row.stars)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
				<Pagination>
					<PaginationContent>
						<PaginationItem>
							<PaginationPrevious href="#" />
						</PaginationItem>
						<PaginationItem>
							<PaginationLink href="#" isActive>
								1
							</PaginationLink>
						</PaginationItem>
						<PaginationItem>
							<PaginationLink href="#">2</PaginationLink>
						</PaginationItem>
						<PaginationItem>
							<PaginationNext href="#" />
						</PaginationItem>
					</PaginationContent>
				</Pagination>
				<div className="flex flex-wrap gap-4">
					{ITEM_VARIANTS.map((variant) => (
						<Item className="w-full sm:w-56" key={variant} variant={variant}>
							<ItemMedia variant="icon">
								<BookOpenIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle className="capitalize">{variant}</ItemTitle>
								<ItemDescription>Item variant</ItemDescription>
							</ItemContent>
						</Item>
					))}
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<div className="flex flex-col gap-4">
						<Item>
							<ItemMedia variant="icon">
								<BookOpenIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>Read the story</ItemTitle>
								<ItemDescription>5 minutes · 2 stars</ItemDescription>
							</ItemContent>
						</Item>
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<InboxIcon />
								</EmptyMedia>
								<EmptyTitle>No messages</EmptyTitle>
								<EmptyDescription>
									Your mentor will write soon.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					</div>
					<Calendar mode="single" className="w-fit" />
				</div>
			</Section>
			<Section title="Weekday heatmap · 3 months">
				<CalendarHeatmap
					data={HEATMAP_DATA}
					blockSize={24}
					blockMargin={4}
					colors={{ scale: "var(--color-chart-5)" }}
					labels={{ cellLabel: "{{date}}: {{value}} min watched" }}
				>
					<CalendarHeatmapBody>
						{({ activity, dayIndex, weekIndex }) => (
							<CalendarHeatmapBlock
								activity={activity}
								dayIndex={dayIndex}
								weekIndex={weekIndex}
								tooltip={(day) => (
									<>
										<p className="font-heading">
											{format(parseISO(day.date), "PPP")}
										</p>
										<p className="text-foreground/70">
											{day.value} min watched
										</p>
									</>
								)}
							/>
						)}
					</CalendarHeatmapBody>
					<CalendarHeatmapFooter>
						<CalendarHeatmapStat>
							{({ data }) =>
								`${data.filter((day) => day.value > 0).length} active days`
							}
						</CalendarHeatmapStat>
						<CalendarHeatmapLegend />
					</CalendarHeatmapFooter>
				</CalendarHeatmap>
			</Section>
		</>
	);
}
