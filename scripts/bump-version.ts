import fs from "node:fs";
import path from "node:path";

type BumpKind = "patch" | "minor" | "major";

const args = process.argv.slice(2);
const bumpKind = args[0] as BumpKind | undefined;
if (bumpKind !== "patch" && bumpKind !== "minor" && bumpKind !== "major") {
  console.error(
    "Usage: bun run scripts/bump-version.ts <patch|minor|major> [--pkg <path/to/package.json>]"
  );
  process.exit(1);
}

const pkgFlagIndex = args.indexOf("--pkg");
const targetPkgRel =
  pkgFlagIndex >= 0 && args[pkgFlagIndex + 1]
    ? args[pkgFlagIndex + 1]
    : args.includes("--cli")
    ? "cli/package.json"
    : "package.json";

const pkgPath = path.resolve(process.cwd(), targetPkgRel);
const pkgRaw = fs.readFileSync(pkgPath, "utf8");
const pkg = JSON.parse(pkgRaw) as {
  name?: string;
  version?: string;
  [key: string]: unknown;
};

const current = pkg.version ?? "0.1.0";
const match = /^(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(current);
if (!match) {
  console.error(`Invalid semver in ${targetPkgRel}: "${current}"`);
  process.exit(1);
}

let major = Number(match[1]);
let minor = Number(match[2]);
let patch = Number(match[3]);

if (bumpKind === "major") {
  major += 1;
  minor = 0;
  patch = 0;
} else if (bumpKind === "minor") {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}

const nextVersion = `${major}.${minor}.${patch}`;
pkg.version = nextVersion;

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

const label = targetPkgRel === "cli/package.json" ? "CLI" : "app";
console.log(`Bumped ${label} version (${targetPkgRel}): v${current} -> v${nextVersion}`);
console.log(
  `Next step: git add ${targetPkgRel} && git commit -m "chore(release): ${label} v${nextVersion}"`
);
