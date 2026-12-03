"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type Address, addressZod } from "backend/config";
import { SelectStudentSchema } from "backend/db";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { Spinner } from "design/ui/spinner";
import { toast } from "design/ui/toast";
import { Countries, type CountryCodes } from "utils";
import type { z } from "zod";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const homeSchema = SelectStudentSchema.pick({ country: true }).extend({
	// All fields blank means no address (saved as null).
	address: addressZod.partial(),
});

type HomeValues = z.infer<typeof homeSchema>;
type AddressValues = HomeValues["address"];
type AddressKey = keyof AddressValues;

function toAddressValues(address: Address | null | undefined): AddressValues {
	return {
		line1: address?.line1,
		line2: address?.line2,
		city: address?.city,
		state: address?.state,
		postalCode: address?.postalCode,
		country: address?.country,
	};
}

// `undefined` means the address is partly filled, so the user must finish it.
function toServerAddress(address: AddressValues): Address | null | undefined {
	if (Object.values(address).every((value) => !value?.trim())) return null;

	const { line1, line2, city, state, postalCode, country } = address;
	if (!line1 || !city || !state || !postalCode || !country) return undefined;

	return {
		line1,
		line2: line2?.trim() || undefined,
		city,
		state,
		postalCode,
		country,
	};
}

const countryOptions = Object.entries(Countries).map(([code, name]) => ({
	value: code,
	label: name,
}));

const addressFields: {
	key: AddressKey;
	label: string;
	placeholder?: string;
}[] = [
	{ key: "line1", label: "Street Line 1", placeholder: "123 Main St" },
	{ key: "line2", label: "Street Line 2 (optional)" },
	{ key: "city", label: "City" },
	{ key: "state", label: "State" },
	{ key: "postalCode", label: "Postal Code" },
	{ key: "country", label: "Country" },
];

export function HomeForm({ student }: { student: StudentData }) {
	// Keep "where you stay now" in sync when it was the same as home.
	const currentIsSame =
		!student.currentAddress ||
		JSON.stringify(student.currentAddress) === JSON.stringify(student.address);

	const { mutateAsync, isPending } = useMutation(
		api.student.update.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.student.get.queryKey(),
					api.core.self.student.queryKey(),
				]);
				toast.add({ title: "Saved!", type: "success" });
			},
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't save that",
					type: "error",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			country: student.country ?? null,
			address: toAddressValues(student.address),
		} as HomeValues,
		validators: {
			onSubmit: homeSchema as GetFormZod<typeof homeSchema>,
		},
		onSubmit: async ({ value }) => {
			const address = toServerAddress(value.address);
			if (address === undefined) {
				toast.add({
					title: "Finish the address or clear all of it",
					type: "error",
				});
				return;
			}

			const currentAddress = currentIsSame ? address : undefined;
			await mutateAsync({ country: value.country, address, currentAddress });
			form.reset(value);
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Home Address</CardTitle>
					<CardDescription>Where we can reach your family</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="country"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>
										Country you live in
									</FieldLabel>
									<Select
										items={countryOptions}
										value={field.state.value ?? null}
										disabled={isPending}
										onValueChange={(val) =>
											field.handleChange((val as CountryCodes) || null)
										}
									>
										<SelectTrigger id={field.name} className="w-full">
											<SelectValue placeholder="Pick your country" />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{countryOptions.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectGroup>
										</SelectContent>
									</Select>
								</Field>
							)}
						/>

						{addressFields.map((input) => (
							<form.Field
								key={input.key}
								name={`address.${input.key}`}
								children={(field) => (
									<Field>
										<FieldLabel htmlFor={field.name}>{input.label}</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											placeholder={input.placeholder}
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) =>
												field.handleChange(e.target.value || undefined)
											}
											disabled={isPending}
										/>
									</Field>
								)}
							/>
						))}
					</FieldGroup>
				</CardContent>

				<form.Subscribe
					selector={(state) => [state.canSubmit, state.isDirty]}
					children={([canSubmit, isDirty]) => (
						<CardFooter className="justify-end gap-2">
							<Button
								type="button"
								variant="amber"
								onClick={() => form.reset()}
								disabled={!isDirty || isPending}
							>
								Reset
							</Button>
							<Button
								type="submit"
								disabled={!isDirty || isPending || !canSubmit}
							>
								{isPending && <Spinner />}
								Save
							</Button>
						</CardFooter>
					)}
				/>
			</Card>
		</form>
	);
}
