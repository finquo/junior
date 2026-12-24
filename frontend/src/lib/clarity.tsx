"use client";

import Clarity from "@microsoft/clarity";
import { useEffect } from "react";

export function MicrosoftClarity({ projectId }: { projectId: string }) {
	useEffect(() => {
		if (!projectId) return;
		Clarity.init(projectId);
	}, [projectId]);

	return null;
}
