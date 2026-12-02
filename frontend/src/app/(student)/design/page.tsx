import { Button } from "design/ui/button";

export default function Page() {
	return (
		<div className="flex flex-wrap items-center gap-4">
			<Button>Default</Button>
			<Button variant="neutral">Neutral</Button>
			<Button variant="reverse">Reverse</Button>
			<Button variant="noShadow">No shadow</Button>
		</div>
	);
}
