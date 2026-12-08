"use client";

import { CalendarClockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { formatCountdown, formatDateTime, getRelateTime } from "utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function StartAtCountdown({ startAt }: { startAt: Date }) {
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		const interval = window.setInterval(() => setNow(Date.now()), 1000);
		return () => window.clearInterval(interval);
	}, []);

	const remaining = startAt.getTime() - now;
	const title =
		remaining > 0
			? `First lesson in ${formatCountdown(remaining)}`
			: `First lesson date passed ${getRelateTime(startAt)} ago`;

	return (
		<Alert>
			<CalendarClockIcon />
			<AlertTitle>{title}</AlertTitle>
			<AlertDescription>
				The student wants to start on {formatDateTime(startAt)}.
			</AlertDescription>
		</Alert>
	);
}
