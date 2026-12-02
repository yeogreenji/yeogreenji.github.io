/* AgentLint: lint CLAUDE.md / AGENTS.md / .cursorrules, Claude Code settings.json and .mcp.json. MIT. */
(function (root) {
  var SECRET_RES = [
    [/\bsk-ant-[A-Za-z0-9_-]{20,}/, "Anthropic API key"],
    [/\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{32,}/, "OpenAI-style API key"],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "GitHub token"],
    [/\bgithub_pat_[A-Za-z0-9_]{40,}/, "GitHub fine-grained token"],
    [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key ID"],
    [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, "Slack token"],
    [/\bAIza[0-9A-Za-z_-]{35}\b/, "Google API key"],
    [/\bsk_live_[0-9A-Za-z]{20,}/, "Stripe live secret key"],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"],
    [/\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, "JWT"],
    [/postgres(?:ql)?:\/\/[^:\s]+:[^@\s]{6,}@/, "database URL with password"]
  ];
  var HOOK_EVENTS = ["PreToolUse", "PostToolUse", "UserPromptSubmit", "Notification", "Stop", "SubagentStop", "PreCompact", "SessionStart", "SessionEnd"];
  var MATCHER_EVENTS = ["PreToolUse", "PostToolUse", "PreCompact", "SessionStart", "Notification"];
  var SETTINGS_KEYS = ["$schema", "permissions", "hooks", "env", "model", "apiKeyHelper", "cleanupPeriodDays", "includeCoAuthoredBy", "statusLine", "outputStyle",
    "enableAllProjectMcpServers", "enabledMcpjsonServers", "disabledMcpjsonServers", "forceLoginMethod", "awsAuthRefresh", "awsCredentialExport",
    "disableAllHooks", "spinnerTipsEnabled", "alwaysThinkingEnabled", "sandbox", "plugins", "enabledPlugins", "extraKnownMarketplaces", "theme",
    "companyAnnouncements", "forceLoginOrgUUID", "subagentStatusLine", "attribution", "language"];
  var PERM_KEYS = ["allow", "deny", "ask", "defaultMode", "additionalDirectories", "disableBypassPermissionsMode"];
  var MODES = ["default", "acceptEdits", "plan", "bypassPermissions", "dontAsk"];
  var VAGUE = [/\b(write|use) (clean|good|nice|quality|readable) code\b/i, /\bbe careful\b/i, /\bfollow best practices\b/i, /\bmake sure (it|everything) works\b/i, /\bdon'?t make mistakes\b/i, /\bthink step by step\b/i];
  var HOOKISH = /\b(never|must not|do not|don'?t|always)\b[^.\n]{0,60}\b(edit|modify|touch|commit|push|run|delete|rm\b|read|format|lint|test)/i;

  function add(out, level, file, line, msg, fix) { out.push({ level: level, file: file, line: line || null, message: msg, fix: fix || "" }); }
  function lineOf(text, idx) { return text.slice(0, idx).split("\n").length; }
  function scanSecrets(out, file, text) {
    SECRET_RES.forEach(function (r) {
      var m = r[0].exec(text);
      if (m) add(out, "error", file, lineOf(text, m.index), "Looks like " + (/^[aeiouAEIOU]/.test(r[1]) ? "an " : "a ") + r[1] + " is committed in this file.", "Remove it, rotate the key, and load it from an environment variable instead.");
    });
  }

  function lintInstructions(name, text) {
    var out = [], lines = text.split("\n");
    scanSecrets(out, name, text);
    if (!text.trim()) { add(out, "error", name, null, "File is empty."); return out; }
    var words = text.split(/\s+/).length;
    if (lines.length > 400 || text.length > 40000) add(out, "warn", name, null, "Very long (" + lines.length + " lines, ~" + Math.round(words * 1.3) + " tokens). It is loaded into context on every session.", "Keep commands, layout and key rules here; move long docs to separate files the agent reads on demand.");
    else if (lines.length > 200) add(out, "info", name, null, lines.length + " lines. Long instruction files dilute the rules that matter.", "Aim for under ~200 lines.");
    if (!/(npm|pnpm|yarn|bun|make|cargo|go |pytest|uv |poetry|gradle|mvn|dotnet|rake|bundle|composer|mix |deno )[^\n]*(test|build|lint|check|run)/i.test(text) && !/```(bash|sh|shell|console)?\n[^`]*(test|build)/i.test(text))
      add(out, "warn", name, null, "No build or test command found.", "Add the exact commands to build, test and lint (e.g. `npm test`), so the agent can verify its own changes.");
    var seen = {};
    lines.forEach(function (l, i) {
      var t = l.trim();
      VAGUE.forEach(function (re) { if (re.test(t)) add(out, "info", name, i + 1, "Vague instruction: \"" + t.slice(0, 70) + "\"", "Replace with a concrete, checkable rule (a command to run, a pattern to use, a file to avoid)."); });
      if (HOOKISH.test(t) && /^[-*\d]/.test(t)) add(out, "info", name, i + 1, "Hard rule that could be enforced: \"" + t.slice(0, 70) + "\"", "Rules in instruction files can be forgotten in long sessions. Enforce must-never rules with a PreToolUse hook that exits with code 2.");
      if (t.length > 25 && !/^[#|`-]+$/.test(t)) { if (seen[t]) add(out, "warn", name, i + 1, "Duplicate line (also on line " + seen[t] + ").", "Remove the duplicate."); else seen[t] = i + 1; }
      var abs = /(?:^|\s)(\/Users\/[^\s`]+|\/home\/[^\s`]+|[A-Z]:\\\\Users\\\\[^\s`]+)/.exec(l);
      if (abs) add(out, "warn", name, i + 1, "Machine-specific absolute path: " + abs[1].slice(0, 60), "Use a path relative to the repo root so it works for everyone.");
    });
    if (/^#\s/m.test(text) === false && lines.length > 40) add(out, "info", name, null, "No headings.", "Group rules under a few headings (Commands, Layout, Rules) so they are easy to scan.");
    return out;
  }

  function parseJSON(name, text, out) {
    try { return JSON.parse(text); } catch (e) {
      var m = /position (\d+)/.exec(e.message); add(out, "error", name, m ? lineOf(text, +m[1]) : null, "Invalid JSON: " + e.message, "Fix the syntax; comments and trailing commas are not allowed.");
      return null;
    }
  }

  function lintSettings(name, text) {
    var out = [], s = parseJSON(name, text, out);
    scanSecrets(out, name, text);
    if (!s) return out;
    if (typeof s !== "object" || Array.isArray(s)) { add(out, "error", name, null, "Top level must be an object."); return out; }
    Object.keys(s).forEach(function (k) { if (SETTINGS_KEYS.indexOf(k) < 0) add(out, "warn", name, null, "Unknown top-level key \"" + k + "\".", "Check spelling; unknown keys are ignored."); });
    var p = s.permissions;
    if (p) {
      Object.keys(p).forEach(function (k) { if (PERM_KEYS.indexOf(k) < 0) add(out, "warn", name, null, "Unknown key permissions." + k + "."); });
      ["allow", "deny", "ask"].forEach(function (k) {
        if (p[k] && !Array.isArray(p[k])) add(out, "error", name, null, "permissions." + k + " must be an array of rule strings.");
        (Array.isArray(p[k]) ? p[k] : []).forEach(function (r) {
          if (typeof r !== "string") { add(out, "error", name, null, "permissions." + k + " contains a non-string rule."); return; }
          if (!/^[A-Za-z_][\w-]*(__[\w-]+)*(\(.*\))?$/.test(r) && !/^mcp__/.test(r)) add(out, "warn", name, null, "Rule \"" + r + "\" does not look like Tool or Tool(specifier).");
          if (k === "allow" && /^(Bash|Bash\(\*\)|Bash\(:\*\)|Bash\(\*:\*\))$/.test(r)) add(out, "warn", name, null, "permissions.allow has \"" + r + "\": every shell command runs without asking.", "Allow specific commands instead, e.g. \"Bash(npm run test:*)\".");
          if (k === "allow" && /^Bash\((curl|wget|rm|sudo|git push)/.test(r)) add(out, "warn", name, null, "Risky auto-allowed command: \"" + r + "\".", "Move it to \"ask\" or narrow it.");
        });
      });
      var deny = (p.deny || []).join(" ");
      if (!/\.env/.test(deny)) add(out, "info", name, null, "No deny rule for .env files.", "Add \"Read(./.env)\" and \"Read(./.env.*)\" to permissions.deny so secrets are not read into context.");
      if (p.defaultMode && MODES.indexOf(p.defaultMode) < 0) add(out, "error", name, null, "permissions.defaultMode \"" + p.defaultMode + "\" is not valid.", "Use one of: " + MODES.join(", ") + ".");
      if (p.defaultMode === "bypassPermissions") add(out, "warn", name, null, "defaultMode is bypassPermissions: no prompts for anything.", "Only use this in a disposable container. Prefer acceptEdits plus a tight allow list.");
    }
    var h = s.hooks;
    if (h) {
      if (typeof h !== "object" || Array.isArray(h)) add(out, "error", name, null, "hooks must be an object keyed by event name.");
      else Object.keys(h).forEach(function (ev) {
        if (HOOK_EVENTS.indexOf(ev) < 0) { add(out, "error", name, null, "Unknown hook event \"" + ev + "\".", "Valid events: " + HOOK_EVENTS.join(", ") + "."); return; }
        if (!Array.isArray(h[ev])) { add(out, "error", name, null, "hooks." + ev + " must be an array of {matcher, hooks:[...]} groups."); return; }
        h[ev].forEach(function (g, gi) {
          var where = "hooks." + ev + "[" + gi + "]";
          if (!g || typeof g !== "object") { add(out, "error", name, null, where + " must be an object."); return; }
          if (g.type && g.command && !g.hooks) { add(out, "error", name, null, where + " has type/command directly.", "Wrap it: {\"matcher\": \"...\", \"hooks\": [{\"type\": \"command\", \"command\": \"...\"}]}."); return; }
          if (!Array.isArray(g.hooks) || !g.hooks.length) add(out, "error", name, null, where + ".hooks must be a non-empty array.");
          if (g.matcher !== undefined && MATCHER_EVENTS.indexOf(ev) < 0) add(out, "info", name, null, where + ": matcher is ignored for " + ev + ".");
          if (g.matcher && /^(edit|write|bash|read)$/.test(g.matcher)) add(out, "error", name, null, where + ": matcher \"" + g.matcher + "\" is lower-case. Tool names are case-sensitive.", "Use \"" + g.matcher[0].toUpperCase() + g.matcher.slice(1) + "\".");
          if ((ev === "PreToolUse" || ev === "PostToolUse") && g.matcher && /\bEdit\b/.test(g.matcher) && !/Write/.test(g.matcher)) add(out, "warn", name, null, where + ": matcher covers Edit but not Write/MultiEdit.", "Use \"Edit|Write|MultiEdit\" so new files are covered too.");
          (g.hooks || []).forEach(function (k, ki) {
            var w2 = where + ".hooks[" + ki + "]";
            if (!k || k.type !== "command" && k.type !== "prompt") add(out, "error", name, null, w2 + ".type must be \"command\" (or \"prompt\").");
            if (k && k.type === "command" && !k.command) add(out, "error", name, null, w2 + " has no command.");
            if (k && typeof k.command === "string") {
              var c = k.command.trim();
              if (/^(\.\/|\.claude\/|[\w-]+\/[\w./-]+\.(sh|py|js))/.test(c)) add(out, "warn", name, null, w2 + ": relative script path \"" + c.slice(0, 50) + "\".", "Hooks run from the current directory, which can change. Use \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/... .");
              if (/\$CLAUDE_PROJECT_DIR\//.test(c) && !/"\$CLAUDE_PROJECT_DIR"/.test(c)) add(out, "info", name, null, w2 + ": quote \"$CLAUDE_PROJECT_DIR\" so paths with spaces work.");
              if (/\bexit 1\b/.test(c) && ev === "PreToolUse") add(out, "warn", name, null, w2 + ": exit 1 does not block the tool call.", "Exit with code 2 to block and send stderr back to the agent.");
            }
            if (k && k.timeout !== undefined && (typeof k.timeout !== "number" || k.timeout <= 0)) add(out, "error", name, null, w2 + ".timeout must be a positive number of seconds.");
          });
        });
      });
    }
    if (s.env) Object.keys(s.env).forEach(function (k) { if (/KEY|TOKEN|SECRET|PASSWORD/i.test(k) && s.env[k] && !/^\$\{/.test(s.env[k])) add(out, "warn", name, null, "env." + k + " holds a literal secret in a settings file.", "Keep secrets in settings.local.json (gitignored) or your shell environment."); });
    return out;
  }

  function lintMcp(name, text) {
    var out = [], s = parseJSON(name, text, out);
    scanSecrets(out, name, text);
    if (!s) return out;
    if (!s.mcpServers || typeof s.mcpServers !== "object") { add(out, "error", name, null, "Missing \"mcpServers\" object."); return out; }
    Object.keys(s.mcpServers).forEach(function (n) {
      var v = s.mcpServers[n], w = "mcpServers." + n;
      if (!v.command && !v.url) add(out, "error", name, null, w + " needs \"command\" (stdio) or \"url\" (http/sse).");
      if (v.type && ["stdio", "http", "sse"].indexOf(v.type) < 0) add(out, "error", name, null, w + ".type \"" + v.type + "\" is not stdio, http or sse.");
      if (v.url && !v.type) add(out, "warn", name, null, w + " has a url but no type.", "Add \"type\": \"http\" (or \"sse\").");
      if (v.url && /^http:\/\/(?!localhost|127\.0\.0\.1)/.test(v.url)) add(out, "warn", name, null, w + " uses plain http to a remote host.");
      if (v.command === "npx" && Array.isArray(v.args) && v.args.some(function (a) { return /^[@\w][\w./-]*$/.test(a) && !/@\d/.test(a) && !/^-/.test(a); }) && !v.args.some(function (a) { return /@\d/.test(a); }))
        add(out, "info", name, null, w + ": npx package version is not pinned.", "Pin a version (pkg@1.2.3) so a new release cannot change what runs.");
      Object.keys(v.env || {}).forEach(function (k) { var val = String(v.env[k]); if (/KEY|TOKEN|SECRET|PASSWORD/i.test(k) && val && !/^\$\{[A-Z0-9_]+(:-[^}]*)?\}$/.test(val)) add(out, "warn", name, null, w + ".env." + k + " is a literal value in a committed file.", "Use \"${" + k + "}\" and set it in your environment."); });
      Object.keys(v.headers || {}).forEach(function (k) { var val = String(v.headers[k]); if (/auth|key|token/i.test(k) && !/\$\{/.test(val)) add(out, "warn", name, null, w + ".headers." + k + " is a literal credential.", "Use ${VAR} expansion."); });
    });
    return out;
  }

  function detect(name, text) {
    var n = (name || "").toLowerCase();
    if (/mcp\.json$/.test(n)) return "mcp";
    if (/settings(\.local)?\.json$/.test(n)) return "settings";
    if (/\.json$/.test(n)) { try { var j = JSON.parse(text); return j.mcpServers ? "mcp" : "settings"; } catch (e) { return "settings"; } }
    if (!n) { var t = text.trim(); if (t[0] === "{") { return /"mcpServers"/.test(t) ? "mcp" : "settings"; } }
    return "instructions";
  }
  function lint(name, text) {
    var kind = detect(name, text);
    var r = kind === "mcp" ? lintMcp(name, text) : kind === "settings" ? lintSettings(name, text) : lintInstructions(name, text);
    var order = { error: 0, warn: 1, info: 2 };
    r.sort(function (a, b) { return order[a.level] - order[b.level] || (a.line || 0) - (b.line || 0); });
    return { kind: kind, results: r };
  }
  var api = { lint: lint, detect: detect };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.AgentLint = api;
})(this);
