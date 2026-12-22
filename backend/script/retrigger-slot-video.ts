import { CopyObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { mediaKey, mediaPath } from "@/media/config";

const id = "demo";
const index = 0;

if (!id) {
	console.error("Set id in the script");
	process.exit(1);
}

const key = mediaPath(mediaKey(id, `videos/${index}.mp4`));

const head = await bucket.send(
	new HeadObjectCommand({
		Bucket: MEDIA_BUCKET,
		Key: key,
	}),
);

await bucket.send(
	new CopyObjectCommand({
		Bucket: MEDIA_BUCKET,
		CopySource: `${MEDIA_BUCKET}/${key}`,
		Key: key,
		MetadataDirective: "REPLACE",
		Metadata: {
			...head.Metadata,
			"triggered-at": new Date().toISOString(),
		},
	}),
);

console.log(`retriggered ${key}`);

process.exit(0);
