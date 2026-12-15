import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Client Bundle Secret Isolation", () => {
  it("never references server-only secrets or admin clients in client components", () => {
    const root = path.resolve(__dirname, "../../..");
    const candidateDirs = [path.join(root, "src/components"), path.join(root, "src/app")];
    const files = candidateDirs.flatMap(walkFiles);

    for (const file of files) {
      if (file.includes(`${path.sep}api${path.sep}`) || file.includes("__tests__")) {
        continue;
      }
      const content = fs.readFileSync(file, "utf8");
      if (content.includes('"use client"') || content.includes("'use client'")) {
        expect(content).not.toContain("VAPID_PRIVATE_KEY");
        expect(content).not.toContain("REMINDER_WORKER_SECRET");
        expect(content).not.toContain("createServiceRoleClient");
        expect(content).not.toContain("createAuthAdminClient");
      }
    }
  });
});
