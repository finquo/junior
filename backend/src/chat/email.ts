import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "Finquo Junior <system@app.finquo.ai>";
const DEFAULT_LOGIN_LINK = `https://${process.env.DOMAIN_NAME || "app.finquo.ai"}/login`;

export const buildLoginLink = (credentials?: {
	email: string;
	password: string;
}) => {
	const url = new URL(DEFAULT_LOGIN_LINK);
	if (credentials) {
		url.searchParams.set("email", credentials.email);
		url.searchParams.set("password", credentials.password);
	}
	return url.toString();
};

const escapeHtml = (value: string) =>
	value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");

const sendEmail = async ({
	to,
	subject,
	html,
}: {
	to: string;
	subject: string;
	html: string;
}) => {
	if (!to || to.trim().toLowerCase().endsWith("@finquo.ai")) return;

	try {
		await resend.emails.send({
			from: FROM_EMAIL,
			to,
			subject,
			html,
		});
	} catch (error) {
		console.error("[email]", subject, error);
	}
};

export const sendPasswordResetOtpEmail = async ({
	email,
	code,
}: {
	email: string;
	code: string;
}) => {
	await sendEmail({
		to: email,
		subject: "Your Finquo Junior password reset OTP",
		html: `
			<p>Hi,</p>
			<p>Use the following OTP to reset your Finquo Junior password:</p>
			<p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${escapeHtml(code)}</p>
			<p>If you did not request a password reset, you can ignore this email.</p>
		`,
	});
};

export const sendLoginOtpEmail = async ({
	email,
	code,
}: {
	email: string;
	code: string;
}) => {
	await sendEmail({
		to: email,
		subject: "Your Finquo Junior login OTP",
		html: `
			<p>Hi,</p>
			<p>Use the following OTP to sign in to Finquo Junior:</p>
			<p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${escapeHtml(code)}</p>
			<p>If you did not request this code, you can ignore this email.</p>
		`,
	});
};

export const sendWelcomeAccountEmail = async ({
	name,
	email,
	password,
}: {
	name: string;
	email: string;
	password: string;
}) => {
	const safeLoginLink = escapeHtml(buildLoginLink({ email, password }));
	await sendEmail({
		to: email,
		subject: "Welcome to Finquo Junior",
		html: `
			<p>Hi ${escapeHtml(name)},</p>
			<p>Welcome to Finquo Junior! Your account has been created.</p>
			<p>Start learning here: <a href="${safeLoginLink}">${safeLoginLink}</a></p>
			<p>
				<strong>Email:</strong> ${escapeHtml(email)}<br />
				<strong>Password:</strong> ${escapeHtml(password)}
			</p>
			<p>A copy of these credentials will also be shared on WhatsApp.</p>
		`,
	});
};

export const sendPurchaseEmail = async ({
	name,
	email,
	courses,
	amount,
	credentials,
}: {
	name: string;
	email: string;
	courses: string[];
	amount: string;
	credentials?: { email: string; password: string };
}) => {
	const safeLoginLink = escapeHtml(buildLoginLink(credentials));
	const accountHtml = credentials
		? `
			<p>Your account is ready:</p>
			<p>Start learning here: <a href="${safeLoginLink}">${safeLoginLink}</a></p>
			<p>
				<strong>Email:</strong> ${escapeHtml(credentials.email)}<br />
				<strong>Password:</strong> ${escapeHtml(credentials.password)}
			</p>
			<p>A copy of these credentials will also be shared on WhatsApp.</p>
		`
		: `<p>Start learning here: <a href="${safeLoginLink}">${safeLoginLink}</a></p>`;

	await sendEmail({
		to: email,
		subject: "Purchase confirmed — Finquo Junior",
		html: `
			<p>Hi ${escapeHtml(name)},</p>
			<p>We received your payment of <strong>${escapeHtml(amount)}</strong> for <strong>${escapeHtml(courses.join(", "))}</strong>.</p>
			${accountHtml}
		`,
	});
};
