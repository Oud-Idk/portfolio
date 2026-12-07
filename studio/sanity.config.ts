import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { markdownSchema } from "sanity-plugin-markdown";

import { projectType } from "./schemaTypes/projectType";
import { postType } from "./schemaTypes/postType";
import { photoType } from "./schemaTypes/photoType";

/**
 * Standalone Studio, deployed with
 * `pnpm --filter @oud-idk/studio run deploy`.
 *
 * Studio no longer ships inside the Next.js Worker: its bundle is by far the
 * largest part of the app, and hosting it at `<project>.sanity.studio` costs
 * nothing. Uploads live at the main site's `/admin/uploads` page instead, so
 * the custom Studio tool isn't wired in (see `tools/uploadsTool.tsx`).
 */
export default defineConfig({
    name: "default",
    title: "My Portfolio Studio",
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "",
    dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
    plugins: [structureTool(), markdownSchema()],
    schema: {
        types: [projectType, postType, photoType],
    },
});
