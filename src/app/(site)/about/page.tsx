import type { Metadata } from "next";

import { MarkdownWithToc } from "@oud-idk/markdown";
import { BackLink } from "@/components/BackLink";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
    title: "About",
    description:
        "About Dayton Glenn Japaryo — background, experience, and what I'm looking for.",
};

const aboutContent = `
# About Me

Hi! I'm Dayton Glenn Japaryo, a full-stack developer based in North Sumatra, Indonesia.

# Experience

I am still way too young to have work experience, but I have done some projects for clients.
- SolarTuff Company Profile - https://solartuff.co.id/

# Education

- Sekolah BIM: 2016 - 2026
- Yishun Town Secondary School: 2027 - Future

I got accepted into a [school-based scholarship](https://www.moe.gov.sg/financial-matters/awards-scholarships/asean-scholarship/indonesia) by the MOE, so I'll be moving from Indonesia to Singapore for my studies!

# What I'm looking for

Right now I'm open to freelance work. The easiest way to reach me is email me: [dayton@oud-idk.dev](mailto:dayton@oud-idk.dev).
`;

export default async function AboutPage() {
    return (
        <div className="text-foreground antialiased">
            <main className="flex flex-col">
                <BackLink href="/">Home</BackLink>

                {await MarkdownWithToc({ content: aboutContent })}

                <ContactForm />

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p>
                        © {new Date().getFullYear()} Oud • Built with Next.js &
                        Sanity
                    </p>
                    <div className="flex gap-4">
                        <a
                            href="https://github.com/Oud-Idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-foreground"
                        >
                            GitHub
                        </a>
                        <a
                            href="mailto:dayton@oud-idk.dev"
                            className="hover:text-foreground"
                        >
                            Email
                        </a>
                    </div>
                </footer>
            </main>
        </div>
    );
}
