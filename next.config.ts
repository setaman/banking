import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { useTypeScriptCli: true },
  // Claude Code provider spawns a native CLI and loads its SDK at runtime;
  // keep both out of the server bundle.
  serverExternalPackages: [
    "ai-sdk-provider-claude-code",
    "@anthropic-ai/claude-agent-sdk",
  ],
};

export default nextConfig;
