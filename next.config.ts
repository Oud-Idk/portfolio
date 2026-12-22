import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

const nextConfig: NextConfig = {
    reactCompiler: true,
    agentRules: false,
    experimental: {
        inlineCss: true,
        agentUpgrade: false,
    },
    images: {
        // Sanity's CDN already resizes and negotiates modern formats. Use a
        // custom loader instead of Cloudflare Images so image optimization
        // stays free and doesn't need another binding.
        loader: "custom",
        loaderFile: "./src/lib/sanity-image-loader.ts",
        remotePatterns: [
            {
                protocol: "https",
                hostname: "cdn.sanity.io",
                pathname: "/**",
            },
        ],
    },
    async rewrites() {
        return [
            { source: "/rss.xml", destination: "/atom.xml" },
            { source: "/feed.xml", destination: "/atom.xml" },
            { source: "/feed", destination: "/atom.xml" },
        ];
    },
};

const withAnalyzer = bundleAnalyzer({
    enabled: process.env.ANALYZE === "true",
});

export default withAnalyzer(nextConfig);
