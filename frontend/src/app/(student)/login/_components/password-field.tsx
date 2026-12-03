"use client";

import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "design/ui/input-group";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";

/** Neo copy of `(center)/login/_components/password-field`. */
export function PasswordField({
	id,
	value,
	onChange,
	autoComplete,
	defaultVisible = false,
}: {
	id: string;
	value: string;
	onChange: (value: string) => void;
	autoComplete: "current-password" | "new-password";
	defaultVisible?: boolean;
}) {
	const [visible, setVisible] = useState(defaultVisible);

	const Icon = visible ? EyeOffIcon : EyeIcon;
	const label = visible ? "Hide password" : "Show password";
	const type = visible ? "text" : "password";

	return (
		<InputGroup>
			<InputGroupInput
				id={id}
				type={type}
				autoComplete={autoComplete}
				placeholder="super-secret"
				value={value}
				onChange={(e) => onChange(e.target.value)}
			/>
			<InputGroupAddon align="inline-end">
				<InputGroupButton
					size="icon-xs"
					aria-label={label}
					onClick={() => setVisible((v) => !v)}
				>
					<Icon />
				</InputGroupButton>
			</InputGroupAddon>
		</InputGroup>
	);
}
