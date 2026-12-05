"use client";

import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "design/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import {
	Attachment,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "design/ui/attachment";
import { Avatar, AvatarFallback, AvatarGroup } from "design/ui/avatar";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Progress, ProgressLabel, ProgressValue } from "design/ui/progress";
import { Skeleton } from "design/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "design/ui/tabs";
import { RocketIcon } from "lucide-react";
import { Row, Section } from "./section";

const cardVariantNames = [
	"default",
	"main",
	"amber",
	"violet",
	"orange",
	"teal",
] as const;

export function Display() {
	return (
		<Section title="Display">
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{cardVariantNames.map((variant) => (
					<Card key={variant} variant={variant} size="sm">
						<CardHeader>
							<CardTitle className="capitalize">{variant}</CardTitle>
							<CardDescription>{`<Card variant="${variant}">`}</CardDescription>
						</CardHeader>
					</Card>
				))}
			</div>
			<div className="grid gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Saving 101</CardTitle>
						<CardDescription>Module 2 of 5</CardDescription>
					</CardHeader>
					<CardContent>
						<Progress value={64}>
							<ProgressLabel>Saving 101</ProgressLabel>
							<ProgressValue />
						</Progress>
					</CardContent>
					<CardFooter>
						<Button>Continue</Button>
					</CardFooter>
				</Card>
				<div className="flex flex-col gap-4">
					<Alert>
						<RocketIcon />
						<AlertTitle>New course unlocked</AlertTitle>
						<AlertDescription>Budgeting basics is ready.</AlertDescription>
					</Alert>
					<Alert variant="destructive">
						<AlertTitle>Session missed</AlertTitle>
						<AlertDescription>
							Book a new slot with your mentor.
						</AlertDescription>
					</Alert>
				</div>
			</div>
			<Row>
				{(
					[
						"main",
						"main-muted",
						"main-inverted",
						"main-muted-inverted",
					] as const
				).map((variant) => (
					<Attachment key={variant} variant={variant} orientation="thumbnail">
						<AttachmentMedia variant="thumbnail">
							<img src="/banner-blobs.png" alt="Course video thumbnail" />
							<Badge variant="amber">
								{variant === "main" ? "Watched" : "Ready"}
							</Badge>
						</AttachmentMedia>
						<AttachmentContent>
							<AttachmentTitle>Course video</AttachmentTitle>
							<AttachmentDescription>
								Video thumbnail layout
							</AttachmentDescription>
						</AttachmentContent>
					</Attachment>
				))}
			</Row>
			<Tabs defaultValue="videos">
				<TabsList>
					<TabsTrigger value="videos">Videos</TabsTrigger>
					<TabsTrigger value="quizzes">Quizzes</TabsTrigger>
					<TabsTrigger value="notes">Notes</TabsTrigger>
				</TabsList>
				<TabsContent value="videos">12 videos to watch.</TabsContent>
				<TabsContent value="quizzes">3 quizzes waiting.</TabsContent>
				<TabsContent value="notes">No notes yet.</TabsContent>
			</Tabs>
			<Accordion className="space-y-4">
				<AccordionItem value="what">
					<AccordionTrigger>What is a budget?</AccordionTrigger>
					<AccordionContent>
						A plan for how you spend your money.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="why">
					<AccordionTrigger>Why should I save?</AccordionTrigger>
					<AccordionContent>
						So you can buy bigger things later.
					</AccordionContent>
				</AccordionItem>
			</Accordion>
			<Row>
				<AvatarGroup>
					<Avatar>
						<AvatarFallback className="bg-chart-3">AS</AvatarFallback>
					</Avatar>
					<Avatar>
						<AvatarFallback className="bg-chart-4">RK</AvatarFallback>
					</Avatar>
					<Avatar>
						<AvatarFallback className="bg-chart-5">MJ</AvatarFallback>
					</Avatar>
				</AvatarGroup>
				<div className="flex items-center gap-3">
					<Skeleton className="size-10 rounded-full" />
					<div className="flex flex-col gap-2">
						<Skeleton className="h-4 w-40" />
						<Skeleton className="h-4 w-24" />
					</div>
				</div>
			</Row>
		</Section>
	);
}
