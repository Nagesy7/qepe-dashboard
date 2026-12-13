import path from "node:path";
/** @type {import('next').NextConfig} */
export default { reactStrictMode: true, images: { unoptimized: true }, outputFileTracingRoot: path.resolve("."), outputFileTracingIncludes: { "/api/share/[runId]": ["./assets/fonts/**", "./public/og.jpg", "./public/frog-sprite.png", "./public/token.webp", "./public/badges/**"], "/play/opengraph-image": ["./assets/fonts/**", "./public/og.jpg", "./public/frog-sprite.png", "./public/token.webp"] } };
