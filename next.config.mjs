import path from "node:path";
/** @type {import('next').NextConfig} */
export default { reactStrictMode: true, images: { unoptimized: true }, outputFileTracingRoot: path.resolve(".") };
