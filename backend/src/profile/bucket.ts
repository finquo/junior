import {
	GetObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { isNotFound } from "@/stream/bucket";
import { profileImageKey } from "./paths";

/** Presigned PUT so the browser uploads straight to `profile/<userId>`. */
export function createProfileImageUploadURL({
	userId,
	contentType,
	expiresIn = 600,
}: {
	userId: string;
	contentType: string;
	expiresIn?: number;
}) {
	return getSignedUrl(
		bucket,
		new PutObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: profileImageKey(userId),
			ContentType: contentType,
		}),
		{ expiresIn },
	);
}

export async function hasProfileImage(userId: string) {
	try {
		await bucket.send(
			new HeadObjectCommand({
				Bucket: MEDIA_BUCKET,
				Key: profileImageKey(userId),
			}),
		);
		return true;
	} catch (error) {
		if (isNotFound(error)) return false;
		throw error;
	}
}

export function getProfileImageDownloadURL(userId: string, expiresIn = 3600) {
	return getSignedUrl(
		bucket,
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: profileImageKey(userId),
		}),
		{ expiresIn },
	);
}
