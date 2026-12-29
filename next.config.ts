import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { useTypeScriptCli: true },
  // Loaded by Node at runtime instead of bundled. The Claude Code provider
  // spawns a native CLI and needs this; the AI SDK packages are listed to
  // shorten cold builds and the first /assistant load.
  serverExternalPackages: [
    "ai-sdk-provider-claude-code",
    "@anthropic-ai/claude-agent-sdk",
    "ai",
    "@ai-sdk/anthropic",
    "@ai-sdk/google",
    "@ai-sdk/openai",
    "ollama-ai-provider-v2",
  ],
};

export default nextConfig;
