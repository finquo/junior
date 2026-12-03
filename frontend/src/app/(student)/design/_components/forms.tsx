"use client";

import { Checkbox } from "design/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from "design/ui/input-otp";
import { Label } from "design/ui/label";
import { NativeSelect, NativeSelectOption } from "design/ui/native-select";
import { RadioGroup, RadioGroupItem } from "design/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { Slider } from "design/ui/slider";
import { Switch } from "design/ui/switch";
import { Textarea } from "design/ui/textarea";
import { Row, Section } from "./section";

const FRUITS = [
	{ value: "apple", label: "Apple" },
	{ value: "banana", label: "Banana" },
	{ value: "mango", label: "Mango" },
];

export function Forms() {
	return (
		<Section title="Forms">
			<div className="grid gap-4 md:grid-cols-2">
				<Field>
					<FieldLabel htmlFor="design-name">Name</FieldLabel>
					<Input id="design-name" placeholder="Your name" />
					<FieldDescription>What should we call you?</FieldDescription>
				</Field>
				<Field>
					<FieldLabel htmlFor="design-about">About you</FieldLabel>
					<Textarea id="design-about" placeholder="I like..." />
				</Field>
			</div>
			<Row>
				<Label className="flex items-center gap-2">
					<Checkbox defaultChecked />
					Remember me
				</Label>
				<Label className="flex items-center gap-2">
					<Switch defaultChecked />
					Sounds on
				</Label>
				<RadioGroup defaultValue="easy" className="flex gap-4">
					<Label className="flex items-center gap-2">
						<RadioGroupItem value="easy" />
						Easy
					</Label>
					<Label className="flex items-center gap-2">
						<RadioGroupItem value="hard" />
						Hard
					</Label>
				</RadioGroup>
			</Row>
			<Slider defaultValue={[40]} max={100} className="max-w-sm" />
			<Row>
				<Select items={FRUITS} defaultValue="apple">
					<SelectTrigger className="w-48">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{FRUITS.map((fruit) => (
							<SelectItem key={fruit.value} value={fruit.value}>
								{fruit.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<NativeSelect defaultValue="banana" className="w-48">
					{FRUITS.map((fruit) => (
						<NativeSelectOption key={fruit.value} value={fruit.value}>
							{fruit.label}
						</NativeSelectOption>
					))}
				</NativeSelect>
				<InputOTP maxLength={6}>
					<InputOTPGroup>
						<InputOTPSlot index={0} />
						<InputOTPSlot index={1} />
						<InputOTPSlot index={2} />
					</InputOTPGroup>
					<InputOTPSeparator />
					<InputOTPGroup>
						<InputOTPSlot index={3} />
						<InputOTPSlot index={4} />
						<InputOTPSlot index={5} />
					</InputOTPGroup>
				</InputOTP>
			</Row>
		</Section>
	);
}
