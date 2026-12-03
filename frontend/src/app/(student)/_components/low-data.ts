import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Device-local playback preference: caps video at the lowest resolution. */
export const useLowData = create<{
	lowData: boolean;
	setLowData: (lowData: boolean) => void;
}>()(
	persist(
		(set) => ({
			lowData: false,
			setLowData: (lowData) => set({ lowData }),
		}),
		{ name: "student-low-data" },
	),
);
