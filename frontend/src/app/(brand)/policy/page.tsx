import { Badge } from "design/brand/ui/badge";
import { Button } from "design/brand/ui/button";
import { ButtonGroup } from "design/brand/ui/button-group";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "design/ui/hover-card";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "../_components/container";

export const metadata: Metadata = {
	title: "Finquo Junior | Terms, privacy and refund policy",
	description:
		"Terms of purchase, access, sharing, refund and privacy policy for Finquo Junior recorded courses.",
};

const sections = [
	{ id: "purchase-and-pricing", label: "Purchase and pricing" },
	{ id: "access", label: "Access" },
	{ id: "sharing", label: "Sharing" },
	{ id: "refunds", label: "Refunds" },
	{ id: "certificate", label: "Certificate" },
	{ id: "privacy", label: "Privacy" },
	{ id: "contact", label: "Contact" },
] as const;

const contactPhones = [
	{
		display: "+91 97450 01121",
		tel: "tel:+919745001121",
		whatsapp: "https://wa.me/919745001121",
	},
	{
		display: "+971 54 368 9895",
		tel: "tel:+971543689895",
		whatsapp: "https://wa.me/971543689895",
	},
] as const;

export default function Page() {
	return (
		<Container className="mx-auto max-w-2xl space-y-6">
			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<Badge variant="surface">Last updated 10 December 2026</Badge>
						<Button
							variant="outline"
							size="sm"
							render={<Link href="/" />}
							nativeButton={false}
						>
							Back to Home
						</Button>
					</div>
					<CardTitle className="text-2xl">
						Terms, privacy and refund policy
					</CardTitle>
					<CardDescription>For Finquo Junior recorded courses.</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6 text-sm leading-relaxed">
					<nav aria-label="Policy sections" className="flex flex-wrap gap-2">
						{sections.map((section) => (
							<Button
								key={section.id}
								variant="outline"
								size="xs"
								render={<a href={`#${section.id}`} />}
								nativeButton={false}
							>
								{section.label}
							</Button>
						))}
					</nav>

					<section id="purchase-and-pricing" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">
							Purchase and pricing
						</h2>
						<p>
							Finquo Junior recorded courses are sold by FinQuo Versity And
							Edutech Private Limited (&ldquo;Finquo&rdquo;, &ldquo;we&rdquo;).
						</p>
						<ul className="list-disc space-y-1.5 pl-5">
							<li>
								Each course costs <strong>₹1,950, including GST</strong>, paid
								once. There is no subscription.
							</li>
							<li>
								The price is the <strong>same in every country</strong>, for
								every level and for both languages (English and Malayalam).
							</li>
							<li>
								Buy courses together and get{" "}
								<strong>10% off 2 or more courses</strong>.
							</li>
							<li>
								Offer prices may change in the future. The price you pay is the
								one shown when you enrol.
							</li>
						</ul>
					</section>

					<section id="access" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">Access</h2>
						<ul className="list-disc space-y-1.5 pl-5">
							<li>
								We share your child&apos;s login after your payment is
								confirmed.
							</li>
							<li>
								Each course gives <strong>2 years of access</strong> from the
								date you enrol. During that time your child can watch and
								rewatch every video.
							</li>
							<li>
								The course works on a phone, tablet or computer with an internet
								connection.
							</li>
						</ul>
					</section>

					<section id="sharing" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">Sharing</h2>
						<ul className="list-disc space-y-1.5 pl-5">
							<li>
								<strong>Brothers and sisters can share one purchase</strong> of
								a course.
							</li>
							<li>
								Please don&apos;t share login details with anyone outside your
								family.
							</li>
						</ul>
					</section>

					<section id="refunds" className="scroll-mt-6 space-y-3">
						<h2 className="font-semibold text-base text-brand-ink">Refunds</h2>
						<Alert variant="main">
							<AlertTitle>Course purchases are non-refundable.</AlertTitle>
							<AlertDescription>
								Once a course is bought, we can&apos;t refund it, in full or in
								part.
							</AlertDescription>
						</Alert>
						<p>
							Before you enrol, please read the course curriculum on our page
							and contact us with any questions. We&apos;re happy to help you
							choose the right level.
						</p>
					</section>

					<section id="certificate" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">
							Certificate
						</h2>
						<p>
							Your child receives a Finquo Junior certificate after finishing
							all 10 modules and passing every module quiz. A quiz is passed
							with a score of 4 out of 5, and quizzes can be retried.
						</p>
					</section>

					<section id="privacy" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">Privacy</h2>
						<p>We collect only what we need to run the course:</p>
						<ul className="list-disc space-y-1.5 pl-5">
							<li>
								the parent&apos;s name and contact details, to enrol you and
								send progress reports
							</li>
							<li>the child&apos;s name, for their login and certificate</li>
							<li>
								course progress and quiz results, to unlock modules and prepare
								parent reports.
							</li>
						</ul>
						<p>
							We use this information only to provide the course and support
							you. We don&apos;t sell personal information.
						</p>
						<p>
							To ask for a copy of your information, correct it, or delete it,
							email{" "}
							<a
								href="mailto:info@finquo.ai"
								className="underline underline-offset-4"
							>
								info@finquo.ai
							</a>
							.
						</p>
					</section>

					<section id="contact" className="scroll-mt-6 space-y-2">
						<h2 className="font-semibold text-base text-brand-ink">Contact</h2>
						<ul className="list-disc space-y-1.5 pl-5">
							<li>
								Email:{" "}
								<a
									href="mailto:info@finquo.ai"
									className="underline underline-offset-4"
								>
									info@finquo.ai
								</a>
							</li>
							<li>
								Phone and WhatsApp:{" "}
								{contactPhones.map((phone, index) => (
									<span key={phone.display}>
										{index > 0 ? ", " : null}
										<HoverCard>
											<HoverCardTrigger
												render={
													<button
														type="button"
														className="cursor-pointer underline underline-offset-4"
													/>
												}
											>
												{phone.display}
											</HoverCardTrigger>
											<HoverCardContent className="w-auto p-3">
												<ButtonGroup>
													<Button
														size="sm"
														variant="default"
														render={
															<a
																href={phone.whatsapp}
																target="_blank"
																rel="noopener noreferrer"
															/>
														}
														nativeButton={false}
													>
														WhatsApp
													</Button>
													<Button
														size="sm"
														variant="surface"
														render={<a href={phone.tel} />}
														nativeButton={false}
													>
														Call
													</Button>
												</ButtonGroup>
											</HoverCardContent>
										</HoverCard>
									</span>
								))}
							</li>
						</ul>
					</section>
				</CardContent>
				<CardFooter className="border-border border-t-2 pt-4 text-foreground/70 text-xs">
					© 2026 FinQuo Versity And Edutech Private Limited. All rights
					reserved.
				</CardFooter>
			</Card>
		</Container>
	);
}
