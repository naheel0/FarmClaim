"use client";

import { createAgent } from "@ui-sdk/react/agent";

// Exposes ui-sdk component state/actions to agents once the page renders.
export const uiAgent = createAgent();
