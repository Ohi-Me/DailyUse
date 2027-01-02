import { categories, tools } from "@/registry";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

/**
 * /llms.txt (llmstxt.org): a plain-Markdown map of every tool, so AI assistants can point people to the right page.
 * Built from the registry; no user data is involved.
 */
export function GET() {
  const url = (slug: string) => new URL(`/${slug}`, SITE_URL).toString();
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE} ${tools.length} free online tools that run entirely in the browser: files and text are never uploaded. No sign-up, no limits.`,
    "",
    "Each tool has its own page and accepts its inputs as URL query parameters (for example ?amount=1000), so a link can open a tool pre-filled.",
    "",
    ...[...categories]
      .sort((a, b) => a.order - b.order)
      .flatMap((c) => {
        const list = tools.filter((t) => t.category === c.id);
        if (!list.length) return [];
        return [`## ${c.name}`, "", ...list.map((t) => `- [${t.name}](${url(t.slug)}): ${t.summary}`), ""];
      }),
    "## About",
    "",
    `- [All tools](${url("tools")}): searchable list of every tool`,
    `- [Daily puzzles](${url("puzzles")}): ten puzzles a day, the same for everyone, with a daily and a weekly leaderboard`,
    `- [Privacy](${url("privacy")}): processing happens on the device; nothing is uploaded`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
