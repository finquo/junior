import z from "zod";

export const PROFILE_IMAGE_CONTENT_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
] as const;

export const ProfileImageContentTypeZod = z.enum(PROFILE_IMAGE_CONTENT_TYPES);

/** Largest profile image the frontend lets a user pick. */
export const PROFILE_IMAGE_MAX_SIZE = 2 * 1024 * 1024;
