import { Actions } from "./_components/actions";
import { Data } from "./_components/data";
import { Display } from "./_components/display";
import { Forms } from "./_components/forms";
import { Overlays } from "./_components/overlays";
import { StepperDemo } from "./_components/stepper";

export default function Page() {
	return (
		<>
			<Actions />
			<Forms />
			<Overlays />
			<Display />
			<StepperDemo />
			<Data />
		</>
	);
}
