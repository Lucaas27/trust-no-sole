// Works out the app's version for a TestFlight build. It changes nothing.
// Prints `version` and `new` for GitHub Actions. In the folder named, it writes the version's notes
// and the changelog with them added.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addToChangelog, nextVersion, notes } from "./version.js";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

// The highest, even if HEAD doesn't lead to it: a second build of the same commit is the same version.
// Before the first version there is no tag, so everything so far becomes 1.0.0.
const [tag] = git("tag", "--list", "v[0-9]*", "--sort=-v:refname").split("\n");
const last = tag ? tag.slice(1) : null;
const commits = git("log", "-z", "--format=%H%n%cI%n%B", last ? `v${last}..HEAD` : "HEAD")
  .split("\0")
  .filter(Boolean)
  .map((entry) => {
    const [hash, committerDate, ...message] = entry.split("\n");
    return { hash, committerDate, message: message.join("\n").trim() };
  });

const next = last ? await nextVersion(last, commits) : "1.0.0";
console.log(`version=${next ?? last}`);
console.log(`new=${next !== null}`);

const [folder] = process.argv.slice(2);
if (folder && next) {
  const text = last ? notes(commits) : "The first version.\n";
  const day = new Date().toISOString().slice(0, 10);
  const file = join(import.meta.dirname, "../../CHANGELOG.md");
  const changelog = existsSync(file) ? readFileSync(file, "utf8") : null;
  writeFileSync(join(folder, "notes.md"), text);
  writeFileSync(join(folder, "CHANGELOG.md"), addToChangelog(changelog, next, day, text));
}
