"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
import { Card, CardContent } from "design/ui/card";
import { Kbd, KbdGroup } from "design/ui/kbd";
import { Spinner } from "design/ui/spinner";
import { Toggle } from "design/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "design/ui/toggle-group";
import {
	BoldIcon,
	ItalicIcon,
	MonitorIcon,
	MoonIcon,
	StarIcon,
	SunIcon,
	UnderlineIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Logo } from "@/components/logo";
import { Row, Section } from "./section";

export function Actions() {
	const { theme, setTheme } = useTheme();
	const themeValue = theme ? [theme] : [];

	return (
		<Section title="Actions">
			<Row>
				<Button>Default</Button>
				<Button variant="neutral">Neutral</Button>
				<Button variant="amber">Amber</Button>
				<Button variant="violet">Violet</Button>
				<Button variant="orange">Orange</Button>
				<Button variant="teal">Teal</Button>
				<Button variant="red">Red</Button>
				<Button variant="green">Green</Button>
				<Button variant="reverse">Reverse</Button>
				<Button variant="noShadow">No shadow</Button>
				<Button disabled>Disabled</Button>
			</Row>
			<Row>
				<Button size="xs">Extra small</Button>
				<Button size="sm">Small</Button>
				<Button size="lg">Large</Button>
				<Button size="icon" aria-label="Star">
					<StarIcon />
				</Button>
				<Button>
					<Spinner />
					Loading
				</Button>
			</Row>
			<Row>
				<ButtonGroup>
					<Button variant="neutral">Day</Button>
					<Button variant="neutral">Week</Button>
					<Button variant="neutral">Month</Button>
				</ButtonGroup>
				<Toggle aria-label="Favourite">
					<StarIcon />
				</Toggle>
				<ToggleGroup multiple>
					<ToggleGroupItem value="bold" aria-label="Bold">
						<BoldIcon />
					</ToggleGroupItem>
					<ToggleGroupItem value="italic" aria-label="Italic">
						<ItalicIcon />
					</ToggleGroupItem>
					<ToggleGroupItem value="underline" aria-label="Underline">
						<UnderlineIcon />
					</ToggleGroupItem>
				</ToggleGroup>
			</Row>
			<Card>
				<CardContent className="flex flex-wrap items-center justify-between gap-4">
					<Logo className="h-10" />
					<ToggleGroup
						value={themeValue}
						onValueChange={(value) => value[0] && setTheme(value[0])}
					>
						<ToggleGroupItem value="light">
							<SunIcon />
							Light
						</ToggleGroupItem>
						<ToggleGroupItem value="dark">
							<MoonIcon />
							Dark
						</ToggleGroupItem>
						<ToggleGroupItem value="system">
							<MonitorIcon />
							System
						</ToggleGroupItem>
					</ToggleGroup>
				</CardContent>
			</Card>
			<Row>
				<ToggleGroup defaultValue={["week"]} spacing={0}>
					<ToggleGroupItem value="day">Day</ToggleGroupItem>
					<ToggleGroupItem value="week">Week</ToggleGroupItem>
					<ToggleGroupItem value="month">Month</ToggleGroupItem>
				</ToggleGroup>
				<ToggleGroup defaultValue={["md"]} size="sm">
					<ToggleGroupItem value="sm">Small</ToggleGroupItem>
					<ToggleGroupItem value="md">Medium</ToggleGroupItem>
					<ToggleGroupItem value="lg">Large</ToggleGroupItem>
				</ToggleGroup>
			</Row>
			<Row>
				<Badge>Default</Badge>
				<Badge variant="neutral">Neutral</Badge>
				<Badge variant="main">Main</Badge>
				<Badge variant="amber">Amber</Badge>
				<Badge variant="violet">Violet</Badge>
				<Badge variant="orange">Orange</Badge>
				<Badge variant="teal">Teal</Badge>
				<Badge variant="red">Red</Badge>
				<Badge variant="green">Green</Badge>
				<Badge className="bg-chart-3">Violet</Badge>
				<Badge className="bg-chart-4">Orange</Badge>
				<KbdGroup>
					<Kbd>⌘</Kbd>
					<Kbd>K</Kbd>
				</KbdGroup>
			</Row>
			<Row>
				<Badge size="sm">Small</Badge>
				<Badge>Default</Badge>
				<Badge size="lg">Large</Badge>
			</Row>
		</Section>
	);
}
