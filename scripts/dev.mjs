/**
 * Runs Vite dev server after freeing the listen port (matches vite.config.ts server.port).
 * macOS / Linux: uses lsof. Windows: starts Vite without pre-kill (install WSL or free port manually).
 */
import { execSync, spawn } from "node:child_process";
import { platform } from "node:os";

const PORT = process.env.PORT ?? "5173";

function freePortUnix() {
  try {
    const out = execSync(`lsof -nP -iTCP:${PORT} -sTCP:LISTEN -t`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const pids = out.split(/\s+/).filter(Boolean);
    for (const pid of pids) {
      try {
        execSync(`kill ${pid}`, { stdio: "ignore" });
        console.log(`[dev] Freed port ${PORT} (stopped PID ${pid})`);
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* nothing listening */
  }
}

if (platform() !== "win32") {
  freePortUnix();
}

const child = spawn("vite", [], { stdio: "inherit", shell: true });
child.on("exit", (code, signal) => {
  if (signal) process.exit(1);
  process.exit(code ?? 0);
});
