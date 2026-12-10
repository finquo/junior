import z from "zod";

const PDF = { ".pdf": "application/pdf" } as const;

/** Optional files a lesson can carry, one per kind. */
export const LESSON_FILES = {
	guide: {
		label: "Guide",
		maxSize: 50 * 1024 * 1024,
		types: {
			".ppt": "application/vnd.ms-powerpoint",
			".pptx":
				"application/vnd.openxmlformats-officedocument.presentationml.presentation",
			...PDF,
		},
	},
	worksheet: {
		label: "Worksheet",
		maxSize: 20 * 1024 * 1024,
		types: {
			...PDF,
			".doc": "application/msword",
			".docx":
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		},
	},
} as const;

export type LessonFileKind = keyof typeof LESSON_FILES;

export const LessonFileKindZod = z.enum(["guide", "worksheet"]);

export const getLessonFileTypes = (kind: LessonFileKind) =>
	LESSON_FILES[kind].types as Record<string, string>;

/** Content type by extension, `undefined` if the kind does not accept it. */
export const getLessonFileContentType = (
	kind: LessonFileKind,
	fileName: string,
) =>
	getLessonFileTypes(kind)[
		fileName.slice(fileName.lastIndexOf(".")).toLowerCase()
	];
