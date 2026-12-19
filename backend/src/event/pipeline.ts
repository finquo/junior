import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { AWS_REGION, EVENT_FUNCTION_ARN } from "@/aws/config";
import {
	runMediaPipelineForSlot,
	summarizeAllForSlot,
	summarizeChunksForSlot,
	transcribeChunksForSlot,
} from "@/media/pipeline";

export type MediaPipelineEvent =
	| {
			type: "media-transcribe-chunks";
			id: string;
			index: number;
			onlyMissing?: boolean;
			chunk?: string;
	  }
	| {
			type: "media-summarize-chunks";
			id: string;
			index: number;
	  }
	| {
			type: "media-summarize-all";
			id: string;
	  }
	| {
			type: "media-run-all";
			id: string;
			index: number;
	  };

const lambda = new LambdaClient({ region: AWS_REGION });

export async function invokeMediaPipeline(event: MediaPipelineEvent) {
	await lambda.send(
		new InvokeCommand({
			FunctionName: EVENT_FUNCTION_ARN,
			InvocationType: "Event",
			Payload: Buffer.from(JSON.stringify(event)),
		}),
	);
}

export async function handleMediaPipelineEvent(event: MediaPipelineEvent) {
	switch (event.type) {
		case "media-transcribe-chunks":
			return transcribeChunksForSlot(event);
		case "media-summarize-chunks":
			return summarizeChunksForSlot(event);
		case "media-summarize-all":
			return summarizeAllForSlot(event);
		case "media-run-all":
			return runMediaPipelineForSlot(event);
	}
}
