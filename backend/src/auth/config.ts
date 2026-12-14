export function generateDefaultPassword({
	name,
	email,
	number,
}: {
	name?: string | null;
	email?: string | null;
	number?: string | null;
}) {
	const nameLetters = (name ?? "").replace(/[^A-Za-z]/g, "").toUpperCase();
	const emailLetters = (email?.split("@")[0] ?? "")
		.replace(/[^A-Za-z]/g, "")
		.toUpperCase();

	const letters = (nameLetters || emailLetters).slice(0, 6) || "FINQUO";

	const digits = (number ?? "").replace(/\D/g, "");
	const suffix = digits ? digits.slice(-4).padStart(4, "0") : "1234";

	return `${letters}@${suffix}`;
}
