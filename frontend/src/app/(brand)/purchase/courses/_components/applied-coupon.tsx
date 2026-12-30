import { Badge } from "design/brand/ui/badge";
import { Button } from "design/brand/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/brand/ui/item";
import { TicketPercentIcon } from "lucide-react";
import type { API_Returns } from "@/lib/api";

/** The applied coupon in one card: its code, discount and files, with Remove when the buyer can still change it. */
export function AppliedCoupon({
	coupon,
	note,
	onRemove,
}: {
	coupon: NonNullable<API_Returns["course"]["quote"]["coupon"]>;
	note?: string;
	onRemove?: () => void;
}) {
	return (
		<Item variant="surface">
			<ItemMedia>
				<TicketPercentIcon className="size-4" />
			</ItemMedia>
			<ItemContent>
				<ItemTitle className="flex items-center gap-2">
					{coupon.code}
					{coupon.percentage > 0 && (
						<Badge variant="amber">{coupon.percentage}% off</Badge>
					)}
				</ItemTitle>
				{note && <ItemDescription>{note}</ItemDescription>}
				{coupon.title && <ItemDescription>{coupon.title}</ItemDescription>}
				{coupon.description && (
					<ItemDescription>{coupon.description}</ItemDescription>
				)}
				{coupon.assets.length > 0 && (
					<ul className="mt-1 flex flex-col gap-1 text-sm">
						{coupon.assets.map((asset) => (
							<li key={asset.fileName}>
								{asset.title}
								<span className="block text-brand-muted text-xs">
									{asset.fileName} · sent to you by email and on WhatsApp after
									payment
								</span>
							</li>
						))}
					</ul>
				)}
			</ItemContent>
			{onRemove && (
				<ItemActions>
					<Button type="button" variant="outline" size="xs" onClick={onRemove}>
						Remove
					</Button>
				</ItemActions>
			)}
		</Item>
	);
}
