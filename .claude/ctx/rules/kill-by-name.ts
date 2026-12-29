// Agents restart dev servers by name (`pkill -f "storybook dev"`, `lsof -ti :port
// | xargs kill`): 58 pkill calls in one week of T3 threads (2026-11-10..17),
// mostly glaze E2E loops. A name or port match hits other worktrees' servers and
// the user's apps (twice it closed every desktop app), and the kill/respawn churn
// leaks macOS WindowServer resources. Warn tier: the command still runs — an
// agent sometimes really needs the escape hatch — but it is told the right move.
// Project layer: travels with every glaze checkout, T3 worktrees included.
import { defineRule, type Cmd, type Stmt } from "ctx:rules"

const MESSAGE =
  "按名字/端口杀进程会误杀别的 worktree 和用户桌面应用，反复起杀还会让 WindowServer 泄漏。" +
  "dev server 用 `bun run sb:ensure`（已在跑就复用，HMR 不需要重启）/`bun run sb:stop`；" +
  "其他进程：只 `kill` 你自己启动并记下的 PID（`$!`）。"

const KILLERS = ["pkill", "killall"]
const LOOKUPS = ["lsof", "pgrep", "pidof"]

// xargs options that take their value as the next word.
const XARGS_VALUE_OPTS = new Set([
  "-I", "-J", "-L", "-n", "-P", "-s", "-E", "-d", "-a", "-R", "-S",
  "--replace", "--max-lines", "--max-args", "--max-procs", "--max-chars", "--delimiter", "--arg-file", "--eof",
])

/** The command xargs runs: the first word after its options. */
function xargsCommand(args: (string | null)[]): string | null {
  for (let i = 1; i < args.length; i++) {
    const a = args[i]
    if (a === null) return null
    if (a === "--") return args[i + 1] ?? null
    if (!a.startsWith("-")) return a
    if (XARGS_VALUE_OPTS.has(a)) i++
  }
  return null
}

const isKill = (word: string | null) => word !== null && (word === "kill" || word.endsWith("/kill"))

export default defineRule({
  id: "glaze/kill-by-name",
  severity: "warn",
  explain: MESSAGE,
  tests: {
    valid: [
      "kill 12345",
      "kill $PID",
      "bun run sb:stop",
      "pgrep -f storybook",
      "lsof -ti :6006",
      "lsof -ti :6006; printf '%s\\n' 12345 | xargs kill",
      "lsof -ti :6006 | xargs echo kill",
      "pgrep -f storybook | xargs -n1 ps -p",
      "lsof -ti :6006; kill $(cat my.pid)",
      "printf '%s\\n' 12345 | xargs kill",
    ],
    invalid: [
      { code: 'pkill -f "storybook dev"; sleep 1; bunx playwright test', severity: "warn", rewrite: null },
      { code: "killall node", severity: "warn", rewrite: null },
      { code: "lsof -ti :23240 | xargs kill", severity: "warn", rewrite: null },
      { code: "lsof -ti tcp:6124 | xargs -r kill -9", severity: "warn", rewrite: null },
      { code: "lsof -ti :6124 | sort -u | xargs -r -n 1 kill -9", severity: "warn", rewrite: null },
      { code: "pgrep -f storybook | xargs -I{} kill {}", severity: "warn", rewrite: null },
      { code: "kill $(lsof -ti :6006)", severity: "warn", rewrite: null },
      { code: "kill -9 $(lsof -ti :6006 | head -1)", severity: "warn", rewrite: null },
      { code: "echo $(pgrep -f vite) | xargs kill", severity: "warn", rewrite: null },
    ],
  },
  check(cmd, ctx) {
    for (const call of cmd.calls({ name: KILLERS })) {
      ctx.report({ labels: [call.args.filter((a) => a !== null).slice(0, 3).join(" ")], message: MESSAGE, severity: "warn" })
    }
    // `… | xargs kill` and `kill $(…)` count only when the pid list comes from a
    // name/port lookup through that very pipeline or substitution.
    for (const lookup of cmd.calls({ name: LOOKUPS })) {
      const sink = killSink(cmd, lookup)
      if (sink) ctx.report({ labels: [sink], message: MESSAGE, severity: "warn" })
    }
  },
})

/** Where the lookup's output ends up as kill's targets, if it does. */
function killSink(cmd: Cmd, stmt: Stmt, depth = 0, siblings: Stmt[] = []): string | null {
  const cap = stmt.capturedBy()
  if (!cap || depth > 4) return null
  if (cap.kind === "pipe") {
    const xargs = cap.downstream.find((d) => d.call?.name === "xargs" && isKill(xargsCommand(d.call.args)))
    if (xargs) return "… | xargs kill"
    // The pipeline itself may sit inside `$(…)`: follow its last stage.
    return killSink(cmd, cap.downstream[cap.downstream.length - 1], depth + 1, cap.stages)
  }
  // Substitution: statements are numbered parent first, so the enclosing command
  // is the nearest earlier statement that is a command (pipeline/assignment
  // containers in between have no call).
  for (let i = stmt.id - 1; i >= 0; i--) {
    const outer = cmd.stmts[i]
    if (!outer.call || siblings.some((x) => x.id === outer.id)) continue
    if (outer.call.name === "kill" && outer.call.args.some((a) => a === null)) return "kill $(…)"
    return killSink(cmd, outer, depth + 1)
  }
  return null
}
