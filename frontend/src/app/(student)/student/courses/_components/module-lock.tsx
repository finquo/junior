"use client";

import { LockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";

function formatRemaining(ms: number) {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const parts: string[] = [];

	if (days > 0) parts.push(`${days}d`);
	if (hours > 0 || days > 0) parts.push(`${hours}h`);
	if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
	parts.push(`${seconds}s`);

	return parts.join(" ");
}

function getRemaining(unlockAt: Date | string) {
	return new Date(unlockAt).getTime() - Date.now();
}

export function ModuleLockBadge({
	locked,
	unlockAt,
}: {
	locked: boolean;
	unlockAt: Date | string | null;
}) {
	const [remaining, setRemaining] = useState<number | null>(() => {
		if (!locked || !unlockAt) return null;
		return getRemaining(unlockAt);
	});

	useEffect(() => {
		if (!locked || !unlockAt) {
			setRemaining(null);
			return;
		}

		const update = () => setRemaining(getRemaining(unlockAt));
		update();
		const interval = window.setInterval(update, 1000);
		return () => window.clearInterval(interval);
	}, [locked, unlockAt]);

	if (!locked) return null;

	if (!unlockAt) {
		return (
			<Badge variant="outline">
				<LockIcon />
				Locked until previous module is completed
			</Badge>
		);
	}

	const isUnlocked = remaining !== null && remaining <= 0;

	return (
		<Badge variant="outline">
			<LockIcon />
			{isUnlocked
				? "Unlocking now"
				: `Unlocks in ${formatRemaining(remaining ?? 0)}`}
		</Badge>
	);
}
