import { Badge } from "design/brand/ui/badge";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import { FileIcon, FileTextIcon, ImageIcon } from "lucide-react";
import {
	Attachment,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "@/components/ui/attachment";
import type { API_Returns } from "@/lib/api";

function getAssetVisual(ext: string | undefined) {
	if (ext === "pdf") {
		return {
			Icon: FileTextIcon,
			mediaClass: "bg-red-500/10 text-red-600 dark:text-red-400",
		};
	}
	if (ext === "jpg" || ext === "jpeg" || ext === "png" || ext === "webp") {
		return {
			Icon: ImageIcon,
			mediaClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
		};
	}
	return {
		Icon: FileIcon,
		mediaClass: "bg-brand-primary-soft text-brand-primary",
	};
}

/** The applied coupon in one small card: its code, discount and files, with Remove when the buyer can still change it. */
export function AppliedCoupon({
	coupon,
	note,
	onRemove,
}: {
	coupon: NonNullable<API_Returns["course"]["quote"]["coupon"]> & {
		error?: string | null;
	};
	note?: string;
	onRemove?: () => void;
}) {
	const ifAssets = coupon.assets.length > 0;
	const badgeLabel = coupon.error
		? "Not applied"
		: coupon.percentage > 0
			? `${coupon.percentage}% off`
			: ifAssets
				? "Gift Code Applied"
				: "Code Applied";
	const details = [coupon.title, coupon.description]
		.filter(Boolean)
		.join(" · ");
	const description = coupon.error || details || null;

	return (
		<Card size="sm" variant="surface">
			<CardHeader>
				<CardTitle>{coupon.code}</CardTitle>
				{description && <CardDescription>{description}</CardDescription>}
				{note && <CardDescription>{note}</CardDescription>}
				{badgeLabel && (
					<CardAction>
						<Badge variant="amber">{badgeLabel}</Badge>
					</CardAction>
				)}
			</CardHeader>
			{ifAssets && (
				<CardContent className="grid grid-cols-1 gap-2 lg:grid-cols-2">
					{coupon.assets.map((asset) => {
						const ext = asset.fileName.split(".").pop()?.toLowerCase();
						const { Icon, mediaClass } = getAssetVisual(ext);

						return (
							<Attachment
								key={asset.fileName}
								size="sm"
								className="w-full rounded-brand border-brand-line bg-brand-paper text-brand-ink"
							>
								<AttachmentMedia className={mediaClass}>
									<Icon />
								</AttachmentMedia>
								<AttachmentContent>
									<AttachmentTitle>{asset.title}</AttachmentTitle>
									{asset.description && (
										<AttachmentDescription className="text-brand-muted">
											{asset.description}
										</AttachmentDescription>
									)}
								</AttachmentContent>
								{ext && (
									<AttachmentActions>
										<Badge variant="surface">.{ext}</Badge>
									</AttachmentActions>
								)}
							</Attachment>
						);
					})}
				</CardContent>
			)}
			{onRemove && (
				<CardFooter className="justify-between">
					{ifAssets && (
						<CardDescription>
							Files will be sent to you by email and on WhatsApp after payment.
						</CardDescription>
					)}
					<Button
						type="button"
						variant="destructive"
						size="xs"
						onClick={onRemove}
					>
						Remove
					</Button>
				</CardFooter>
			)}
		</Card>
	);
}
