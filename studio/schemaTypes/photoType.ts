import { defineField, defineType } from "sanity";

export const photoType = defineType({
    name: "photo",
    title: "Photo",
    type: "document",
    fields: [
        defineField({
            name: "title",
            title: "Title",
            type: "string",
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: "slug",
            title: "Slug",
            type: "slug",
            options: { source: "title", maxLength: 96 },
            description:
                "Used for the photo's dedicated page. Falls back to its document id when empty.",
        }),
        defineField({
            name: "image",
            title: "Image",
            type: "image",
            options: { hotspot: true },
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: "alt",
            title: "Alt Text",
            type: "string",
            description:
                "Describe the photo for screen readers. Required by the gallery.",
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: "caption",
            title: "Caption",
            type: "text",
            rows: 2,
        }),
        defineField({
            name: "description",
            title: "Description",
            type: "text",
            rows: 6,
            description: "Optional longer story shown on the photo's own page.",
        }),
        defineField({
            name: "takenAt",
            title: "Taken At",
            type: "datetime",
        }),
        defineField({
            name: "tags",
            title: "Tags",
            type: "array",
            of: [{ type: "string" }],
        }),
        defineField({
            name: "featured",
            title: "Featured",
            type: "boolean",
            description: "Featured photos are shown first in the gallery.",
            initialValue: false,
        }),
    ],
    orderings: [
        {
            title: "Taken date, newest first",
            name: "takenAtDesc",
            by: [{ field: "takenAt", direction: "desc" }],
        },
    ],
    preview: {
        select: {
            title: "title",
            subtitle: "caption",
            media: "image",
        },
    },
});
