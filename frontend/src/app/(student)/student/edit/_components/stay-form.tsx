"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type Address, addressZod } from "backend/config";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Checkbox } from "design/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import { Spinner } from "design/ui/spinner";
import { toast } from "design/ui/toast";
import { z } from "zod";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const staySchema = z.object({
	sameAsHome: z.boolean(),
	// All fields blank means no address (saved as null).
	currentAddress: addressZod.partial(),
});

type StayValues = z.infer<typeof staySchema>;
type AddressValues = StayValues["currentAddress"];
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

export function StayForm({ student }: { student: StudentData }) {
	const sameAsHome =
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
			sameAsHome,
			currentAddress: toAddressValues(student.currentAddress),
		} as StayValues,
		validators: {
			onSubmit: staySchema as GetFormZod<typeof staySchema>,
		},
		onSubmit: async ({ value }) => {
			const currentAddress = value.sameAsHome
				? student.address
				: toServerAddress(value.currentAddress);
			if (currentAddress === undefined) {
				toast.add({
					title: "Finish the address or clear all of it",
					type: "error",
				});
				return;
			}

			await mutateAsync({ currentAddress });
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
					<CardTitle>Where You Stay Now</CardTitle>
					<CardDescription>
						Staying somewhere else for a while? Tell us here.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="sameAsHome"
							children={(field) => (
								<Field orientation="horizontal">
									<Checkbox
										id={field.name}
										checked={field.state.value}
										onCheckedChange={(checked) =>
											field.handleChange(checked === true)
										}
										disabled={isPending}
									/>
									<FieldLabel htmlFor={field.name}>
										Same as my home address
									</FieldLabel>
								</Field>
							)}
						/>

						<form.Subscribe
							selector={(state) => state.values.sameAsHome}
							children={(same) =>
								!same &&
								addressFields.map((input) => (
									<form.Field
										key={input.key}
										name={`currentAddress.${input.key}`}
										children={(field) => (
											<Field>
												<FieldLabel htmlFor={field.name}>
													{input.label}
												</FieldLabel>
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
								))
							}
						/>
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
