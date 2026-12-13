import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import {
  createAiSdkMcpServer,
  type ClaudeCodeSettings,
} from "ai-sdk-provider-claude-code";

import type { AiProfile } from "@/config/ai";
import { financeTools } from "@/lib/ai/tools";

/** Name of the in-process MCP server that exposes the banking tools. */
export const CLAUDE_CODE_MCP_SERVER = "finance";

/** Prefix Claude Code puts in front of every tool of our MCP server. */
export const CLAUDE_CODE_TOOL_PREFIX = `mcp__${CLAUDE_CODE_MCP_SERVER}__`;

/**
 * Claude Code's built-in tools. They all stay denied: the assistant may only
 * read banking data through the finance tools, never touch files, the shell
 * or the network. Deny rules win over allow rules, so this holds even if
 * another option were widened by mistake.
 */
const DENIED_BUILTIN_TOOLS: readonly string[] = [
  "Bash",
  "Read",
  "Write",
  "Edit",
  "Glob",
  "Grep",
  "WebFetch",
  "WebSearch",
  "Task",
  "NotebookEdit",
  "Skill",
];

let sandboxCwd: string | undefined;

/**
 * An empty temp directory, created once per process. Claude Code treats its
 * cwd as the project: pointing it at an empty folder means there is nothing
 * to read, no project CLAUDE.md or settings and no git repo (and so none of
 * this app's own files, including `data/db.json` and `banking.config.json`).
 */
function getSandboxCwd(): string {
  sandboxCwd ??= mkdtempSync(join(tmpdir(), "banking-claude-code-"));
  return sandboxCwd;
}

/** Full MCP tool names (`mcp__finance__<tool>`) of every finance tool. */
export function getFinanceToolNames(): string[] {
  return Object.keys(financeTools).map(
    (name) => `${CLAUDE_CODE_TOOL_PREFIX}${name}`
  );
}

/**
 * Builds the locked-down Claude Code settings for a `claude-code` profile.
 * Banking data is sensitive, so every option below narrows what the local
 * agent can do to "call the finance tools and answer in text".
 *
 * Server-only. The model uses the user's own Claude Code login (subscription);
 * no API key is read from the profile.
 */
export function buildClaudeCodeSettings(
  profile: Pick<AiProfile, "executablePath">
): ClaudeCodeSettings {
  return {
    /**
     * Load no user, project or local settings: no hooks, no extra MCP
     * servers, no permission rules, no CLAUDE.md from the user's machine
     * can change how this agent behaves.
     */
    settingSources: [],
    /** Empty directory, so there is no project for the agent to explore. */
    cwd: getSandboxCwd(),
    /**
     * Empty list = no built-in tools at all (not even the default preset).
     * Only the MCP tools below remain.
     */
    tools: [],
    /** Belt and braces: explicitly deny every built-in that could leak data. */
    disallowedTools: [...DENIED_BUILTIN_TOOLS],
    /** Only our own read-only finance tools are pre-approved. */
    allowedTools: getFinanceToolNames(),
    /**
     * The same tools the other providers use, bridged into an in-process MCP
     * server. They run inside this Node process; nothing is exposed to the
     * network.
     */
    mcpServers: {
      [CLAUDE_CODE_MCP_SERVER]: createAiSdkMcpServer(
        CLAUDE_CODE_MCP_SERVER,
        financeTools
      ),
    },
    /**
     * Normal permission checks. Never bypassPermissions / acceptEdits / auto:
     * anything not allow-listed above must not run.
     */
    permissionMode: "default",
    /**
     * No one answers permission prompts: a request that would need approval
     * is denied automatically instead of waiting for a human who is not there.
     */
    permissionPrompts: "none",
    /** Do not write the conversation to ~/.claude (it would hold bank data). */
    persistSession: false,
    /** Slash commands are not dispatched from user text. */
    allowSlashCommands: false,
    /**
     * Send prompts as written: no `@path` file-mention expansion and no
     * slash-command dispatch, so chat text can never pull in local files.
     */
    verbatimPrompts: true,
    /**
     * Tool results are only trimmed for the browser stream (the agent keeps
     * the full data). The default of 10,000 characters would cut JSON in the
     * middle and break the evidence tables, so allow large results.
     */
    maxToolResultSize: 500_000,
    /**
     * Force the subscription login: an `ANTHROPIC_API_KEY` in the server
     * environment would silently switch Claude Code to pay-per-token billing.
     */
    env: {
      ANTHROPIC_API_KEY: undefined,
      ANTHROPIC_AUTH_TOKEN: undefined,
    },
    /** Custom `claude` binary location; unset uses the bundled/PATH binary. */
    pathToClaudeCodeExecutable: profile.executablePath,
  };
}
