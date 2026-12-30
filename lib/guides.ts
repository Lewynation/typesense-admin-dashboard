import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const GUIDES_DIRECTORY = path.join(process.cwd(), "guides");

export interface Guide {
  /** The file name without ".md", also used in the URL. */
  slug: string;
  title: string;
  summary: string;
  content: string;
}

/**
 * Every markdown file in the guides directory. Only runs while building, so
 * the files aren't needed on the server.
 */
export const getGuides = async (): Promise<Guide[]> => {
  const files = await readdir(GUIDES_DIRECTORY);
  const guides = await Promise.all(
    files
      .filter((file) => file.endsWith(".md"))
      .map(async (file) => {
        const slug = file.slice(0, -".md".length);
        const content = await readFile(
          path.join(GUIDES_DIRECTORY, file),
          "utf8",
        );
        // Expected layout: a "# Title", then an introduction paragraph.
        const [heading, summary = ""] = content.trim().split(/\r?\n\s*\r?\n/);
        return {
          slug,
          title: heading.startsWith("# ") ? heading.slice(2).trim() : slug,
          summary: summary.trim(),
          content,
        };
      }),
  );
  return guides.sort((a, b) => a.title.localeCompare(b.title));
};
