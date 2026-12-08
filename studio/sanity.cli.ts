import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
    api: {
        projectId: process.env.SANITY_STUDIO_PROJECT_ID,
        dataset: process.env.SANITY_STUDIO_DATASET,
    },
    // e.g. "oud-idk" deploys to https://oud-idk.sanity.studio
    studioHost: process.env.SANITY_STUDIO_HOST || undefined,
    // Pins the deploy target so an unattended run can never create a second
    // studio application when the host env var is missing.
    deployment: {
        appId: "s7w5fqpz8bk9rhd12shsfuq6",
    },
});
