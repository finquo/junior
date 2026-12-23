"use client";

import {
	CountryCombobox,
	LocaleMultiCombobox,
} from "design/brand/custom/code-combobox";
import { CurrencyRadio } from "design/brand/custom/currency-radio";
import { PhoneInput } from "design/brand/custom/phone-input";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "design/brand/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/brand/ui/item";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/brand/ui/select";
import { BookOpenIcon, ShieldCheckIcon, SparklesIcon } from "lucide-react";
import { useState } from "react";
import type { CountryCode, CurrencyCode, LocaleCode } from "utils";

export default function BrandDesignPage() {
	const [level, setLevel] = useState<string>("level-1");
	const [country, setCountry] = useState<CountryCode>("IN");
	const [currency, setCurrency] = useState<CurrencyCode>("INR");
	const [languages, setLanguages] = useState<LocaleCode[]>(["en-IN", "ml-IN"]);
	const [phone, setPhone] = useState<string>("");

	return (
		<div className="min-h-screen bg-brand-surface px-6 py-12 text-brand-ink">
			<div className="mx-auto flex max-w-4xl flex-col gap-10">
				<header className="flex flex-col gap-2">
					<h1 className="font-bold text-4xl tracking-tight">
						Brand Design System
					</h1>
					<p className="text-brand-muted">
						Base UI components styled with the courses.finquo.ai palette.
					</p>
				</header>

				<section className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl">Buttons</h2>
					<div className="flex flex-wrap items-center gap-3">
						<Button>Primary</Button>
						<Button variant="soft">Soft</Button>
						<Button variant="outline">Outline</Button>
						<Button variant="surface">Surface</Button>
						<Button variant="ink">Ink</Button>
						<Button variant="amber">Amber</Button>
						<Button variant="teal">Teal</Button>
						<Button variant="ghost">Ghost</Button>
					</div>
				</section>

				<section className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl">Cards</h2>
					<div className="grid gap-4 sm:grid-cols-2">
						<Card>
							<CardHeader>
								<CardTitle>Default Card</CardTitle>
								<CardDescription>
									Paper background with soft lavender-gray border.
								</CardDescription>
							</CardHeader>
							<CardContent>
								<p className="text-brand-ink-2 text-sm">
									20 live 1-on-1 sessions with printed worksheets and a capstone
									project.
								</p>
							</CardContent>
							<CardFooter>
								<Button size="sm">Enroll now</Button>
							</CardFooter>
						</Card>

						<Card variant="elevated">
							<CardHeader>
								<CardTitle>Elevated Card</CardTitle>
								<CardDescription>
									Uses the soft diffused --brand-lift shadow.
								</CardDescription>
							</CardHeader>
							<CardContent>
								<p className="text-brand-ink-2 text-sm">
									Includes 5 bonus sessions on AI, Public Speaking, and Cyber
									Awareness.
								</p>
							</CardContent>
							<CardFooter>
								<Button variant="soft" size="sm">
									Learn more
								</Button>
							</CardFooter>
						</Card>
					</div>
				</section>

				<section className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl">Items</h2>
					<ItemGroup>
						<Item>
							<ItemMedia>
								<BookOpenIcon className="size-5 text-brand-primary" />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>Money Basics (Sessions 1–5)</ItemTitle>
								<ItemDescription>
									Introduction to where money comes from and early choices.
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								<Button variant="soft" size="xs">
									View
								</Button>
							</ItemActions>
						</Item>

						<Item variant="amber">
							<ItemMedia>
								<SparklesIcon className="size-5" />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>Amber Highlight</ItemTitle>
								<ItemDescription className="text-brand-amber-ink/80">
									Level 1 accent variant.
								</ItemDescription>
							</ItemContent>
						</Item>

						<Item variant="teal">
							<ItemMedia>
								<ShieldCheckIcon className="size-5" />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>Teal Highlight</ItemTitle>
								<ItemDescription className="text-brand-teal/80">
									Banking &amp; safety module.
								</ItemDescription>
							</ItemContent>
						</Item>

						<Item variant="red">
							<ItemContent>
								<ItemTitle>Red Alert Item</ItemTitle>
								<ItemDescription className="text-white/80">
									Destructive / urgent state.
								</ItemDescription>
							</ItemContent>
						</Item>
					</ItemGroup>
				</section>

				<section className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl">Form Field &amp; Selector</h2>
					<Card>
						<CardContent>
							<FieldGroup>
								<Field>
									<FieldLabel htmlFor="brand-level-select">
										Course Level
									</FieldLabel>
									<Select
										value={level}
										onValueChange={(val) => {
											if (val) setLevel(val);
										}}
									>
										<SelectTrigger id="brand-level-select">
											<SelectValue placeholder="Choose a level" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="level-1">
												Level 1: Money Basics
											</SelectItem>
											<SelectItem value="level-2">
												Level 2: Banking &amp; Safety
											</SelectItem>
											<SelectItem value="level-3">
												Level 3: Wider World
											</SelectItem>
										</SelectContent>
									</Select>
									<FieldDescription>Selected: {level}</FieldDescription>
									<FieldError />
								</Field>
								<Field>
									<FieldLabel htmlFor="brand-country-select">
										Country
									</FieldLabel>
									<CountryCombobox
										id="brand-country-select"
										value={country}
										onValueChange={setCountry}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="brand-languages-select">
										Languages
									</FieldLabel>
									<LocaleMultiCombobox
										id="brand-languages-select"
										value={languages}
										onValueChange={setLanguages}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="brand-phone-input">
										Phone Number
									</FieldLabel>
									<PhoneInput
										id="brand-phone-input"
										value={phone}
										onChange={setPhone}
										placeholder="Enter phone number"
									/>
								</Field>
								<Field>
									<FieldLabel>Currency</FieldLabel>
									<CurrencyRadio
										currencyCodes={["INR", "USD"]}
										value={currency}
										onValueChange={(next) => {
											if (typeof next === "string")
												setCurrency(next as CurrencyCode);
										}}
									/>
								</Field>
							</FieldGroup>
						</CardContent>
					</Card>
				</section>
			</div>
		</div>
	);
}
