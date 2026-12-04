import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAutoPlay = create<{
	autoPlay: boolean;
	setAutoPlay: (autoPlay: boolean) => void;
}>()(
	persist(
		(set) => ({
			autoPlay: false,
			setAutoPlay: (autoPlay) => set({ autoPlay }),
		}),
		{ name: "student-course-autoplay" },
	),
);
