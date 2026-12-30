// Writes the newest real commit of each project into the "Latest work" part of README.md.
// Run every morning by .github/workflows/latest.yml. No packages needed.
import { readFile, writeFile } from "node:fs/promises";

const USER = "kksingh069";
const PROJECTS = { tracewise: "Tracewise", evendoor: "Evendoor", "My_Portfolio2.O": "Portfolio" };
// Housekeeping commits say little about the work.
const SKIP = /^(merge|build again|roadmap|docs?|readme|bump|price for)\b/i;

const headers = { accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function newest(repo) {
  const res = await fetch(`https://api.github.com/repos/${USER}/${repo}/commits?per_page=30`, { headers });
  if (!res.ok) throw new Error(`${repo}: GitHub answered ${res.status}`);
  const commit = (await res.json()).find((c) => !SKIP.test(c.commit.message));
  if (!commit) return null;
  return { repo, url: commit.html_url, title: commit.commit.message.split("\n")[0], at: new Date(commit.commit.author.date) };
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const safe = (s) => s.replace(/[<>|[\]`]/g, "");

const items = (await Promise.all(Object.keys(PROJECTS).map(newest))).filter(Boolean).sort((a, b) => b.at - a.at);
const lines = items.map((i) => `- **${PROJECTS[i.repo]}**, ${day.format(i.at)}: [${safe(i.title)}](${i.url})`);

const readme = await readFile("README.md", "utf8");
const next = readme.replace(/(<!-- latest:start -->)[\s\S]*?(<!-- latest:end -->)/, (_, a, b) => `${a}\n${lines.join("\n")}\n${b}`);
if (next !== readme) await writeFile("README.md", next);
console.log(lines.join("\n"));
