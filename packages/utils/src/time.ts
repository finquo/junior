import { format } from "ms";

export const getRelateTime = (giveDate: Date, flip = false) => {
	const cal = Date.now() - giveDate.getTime();
	return format(flip ? -cal : cal, {
		long: true,
	});
};

export const getRangeTime = (startDate: Date, endDate: Date) => {
	return format(endDate.getTime() - startDate.getTime(), {
		long: true,
	});
};

export const formatTimeString = (time: string) => {
	const [hours = 0, minutes = 0, seconds = 0] = time.split(":").map(Number);
	const ms = (hours * 3600 + minutes * 60 + seconds) * 1000;
	return format(ms, {
		long: true,
	});
};

export const mergeDateWithTimeString = (date: Date, time: string) => {
	const [hours = 0, minutes = 0, seconds = 0, milliseconds = 0] = time
		.split(":")
		.map(Number);
	const result = new Date(date);
	result.setHours(hours, minutes, seconds, milliseconds);
	return result;
};

export const getDurationFromInterval = (time: string) => {
	const [hours = 0, minutes = 0, seconds = 0, milliseconds = 0] = time
		.split(":")
		.map(Number);

	return hours * 60 + minutes + seconds / 60 + milliseconds / 60_000;
};

export const timeStringToMinutes = (time: string) => {
	const [hours = 0, minutes = 0] = time.split(":").map(Number);
	return hours * 60 + minutes;
};

export const minutesToTimeString = (minutes: number) => {
	const clamped = Math.max(0, Math.min(24 * 60, minutes));
	return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(
		clamped % 60,
	).padStart(2, "0")}`;
};

/** Date and time in the viewer's locale, e.g. "8 Dec 2026, 9:00 am". */
export const formatDateTime = (date: Date) =>
	date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Time left as "5d 3h 20m 10s". */
export const formatCountdown = (ms: number) => {
	const total = Math.max(0, Math.ceil(ms / 1000));
	const days = Math.floor(total / 86400);
	const hours = Math.floor((total % 86400) / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	return `${days}d ${hours}h ${minutes}m ${total % 60}s`;
};

/** "45 sec" under a minute, otherwise "2 min 30 sec" ("2 min" when there are no leftover seconds). */
export const formatSeconds = (seconds: number) => {
	if (seconds < 60) return `${seconds} sec`;
	const rest = seconds % 60;
	const minutes = `${Math.floor(seconds / 60)} min`;
	return rest ? `${minutes} ${rest} sec` : minutes;
};

/** "12m 27s" for a seconds count. */
export const formatMinutesSeconds = (seconds: number) =>
	`${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;

/** "1 hr 10 min", "1 hr" or "45 min" for a minutes count. */
export const formatHoursMinutes = (minutes: number) => {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) return `${rest} min`;
	return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
};
