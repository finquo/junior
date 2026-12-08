import { api, queryClient } from "@/hooks/api";

// Finishing anything can unlock something on another screen, so every progress
// query goes stale together. Playback is left out to keep the player running.
export function refreshProgress() {
	for (const queryKey of [
		api.student.getCourseVideoGroups.key(),
		api.student.getModulePage.key(),
		api.student.getVideoPage.key(),
		api.student.getCourseStepper.key(),
		api.student.getCourseMeta.key(),
		api.student.getCourses.key(),
		api.student.getTodayGoal.key(),
		api.student.get.key(),
	]) {
		void queryClient.invalidateQueries({ queryKey });
	}
}
