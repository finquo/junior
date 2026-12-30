import { transcribeAudioChunk } from "@/ai/transcribe";

const id = "";
const index = 0;
const chunk = "0_audio_0000x.aac";

if (!id || !chunk) {
	console.error("Set id and chunk in the script.");
	process.exit(1);
}

const { outputKey, segments } = await transcribeAudioChunk(
	`${id}/audio-chunks/${index}/${chunk}`,
);

console.log(`transcribed ${outputKey} (${segments.length} segments)`);

process.exit(0);
