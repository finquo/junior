export const PROFILE_ROOT_PREFIX = "profile/";

export const profileImageKey = (userId: string) =>
	`${PROFILE_ROOT_PREFIX}${userId}` as const;

/**
 * What goes into `user.image`. The backend route redirects it to a presigned
 * S3 link; `v` changes on every upload so browsers drop the old picture.
 */
export const getProfileImageUrl = (userId: string, version: number) =>
	`/api/profile/${encodeURIComponent(userId)}?v=${version}`;
