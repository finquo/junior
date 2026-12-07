# TODO

## Rules

1. Write an item only if the user said so.
2. Remove an item only when the task is done.
3. Remind the user if their task is similar to an item in this file.

## Items

### Student video page fetches whole course data

- **Where:** `frontend/src/app/(student)/student/(course)/videos/[id]/page.tsx`, `frontend/src/app/(student)/student/(course)/videos/_components/video-player.tsx`, `frontend/src/app/(student)/student/(course)/videos/_components/video-timeline.tsx`
- **Backend:** `backend/src/api/routers/student.ts` (`getVideoPage` returns `{ courseId, modules }` for the whole course via `getCourseVideoGroupsFor`).
- **Current behavior:** Playback only needs `student.getPlayback` (`sourceUrl/manifestUrl/progress/tryAt`). The page also fetches `student.getVideoPage` (whole-course modules/videos) to resolve video details, render the module timeline, compute autoplay next video, and detect module/course completion on video end. React Query dedupes the same key, but the payload is still the full course structure.
- **Why it matters:** Extra DB work and payload on every video page load; the player depends on whole-course data instead of only video-scoped data.
- **Possible directions (decide before changing):**
  1. Keep as-is (simple, deduped, no new API).
  2. Add a narrower student endpoint for video-page context (courseId + current module/videos/status + next video + course-completion signal) and keep timeline/details on the minimal data they need.
  3. Extend `markVideoWatched` to return `courseCompleted` (and any other completion signal needed) so completion UI does not depend on whole-course page data; autoplay-next/timeline would still need a scoped neighbors/context source.
