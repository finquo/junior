import { spawn } from "node:child_process";
import { AWS_REGION, ENVIRONMENT } from "@/aws/config";

const logGroup = `/aws/lambda/finquo-junior-next-${ENVIRONMENT}`;
const region = AWS_REGION;
const since = process.argv[2] ?? "1h";

const child = spawn(
	"aws",
	[
		"logs",
		"tail",
		logGroup,
		"--region",
		region,
		"--since",
		since,
		"--format",
		"short",
	],
	{
		shell: process.platform === "win32",
		stdio: ["ignore", "pipe", "pipe"],
	},
);

let output = "";
let errors = "";

child.stdout?.setEncoding("utf8");
child.stderr?.setEncoding("utf8");
child.stdout?.on("data", (chunk) => {
	output += chunk;
});
child.stderr?.on("data", (chunk) => {
	errors += chunk;
});

const code = await new Promise<number>((resolve, reject) => {
	child.on("error", reject);
	child.on("close", (value) => resolve(value ?? 1));
});

if (code !== 0) {
	console.error(errors.trim() || `aws logs tail exited with code ${code}`);
	process.exit(code);
}

const entries: string[][] = [];
for (const line of output.split(/\r?\n/)) {
	if (!line.trim()) continue;
	if (/^\d{4}-\d{2}-\d{2}T/.test(line)) {
		entries.push([line]);
	} else if (entries.length > 0) {
		entries[entries.length - 1]!.push(line);
	}
}

const noisy = entries.filter((entry) =>
	entry.some((line) => /ERROR|FATAL|Exception|WARN/i.test(line)),
);

if (noisy.length === 0) {
	console.log(`No errors/warnings in ${logGroup} since ${since}`);
} else {
	console.log(
		`${noisy.length} error/warning event(s) in ${logGroup} since ${since}:\n`,
	);
	for (const entry of noisy) {
		console.log(`${entry.join("\n")}\n`);
	}
}
