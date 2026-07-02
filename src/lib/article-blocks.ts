export type ArticleHeadingBlock = {
  type: "heading";
  level: 2 | 3;
  text: string;
};

export type ArticleParagraphBlock = {
  type: "paragraph";
  text: string;
};

export type ArticleImageBlock = {
  type: "image";
  src: string;
  alt: string;
};

export type ArticlePullQuoteBlock = {
  type: "pullquote";
  text: string;
  attribution: string;
};

export type ArticleListBlock = {
  type: "list";
  ordered: boolean;
  items: string[];
};

export type ArticleDividerBlock = {
  type: "divider";
};

export type ArticleRecipeEmbedBlock = {
  type: "recipe-embed";
  slug: string;
};

export type ArticleBlock =
  | ArticleHeadingBlock
  | ArticleParagraphBlock
  | ArticleImageBlock
  | ArticlePullQuoteBlock
  | ArticleListBlock
  | ArticleDividerBlock
  | ArticleRecipeEmbedBlock;

const IMAGE_PATTERN = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const RECIPE_EMBED_PATTERN = /^\{\{recipe:([a-z0-9]+(?:-[a-z0-9]+)*)\}\}$/;
const ATTRIBUTION_PATTERN = /^[—–-]\s*(.+)$/;

function isListLine(line: string): { ordered: boolean; text: string } | null {
  const bullet = line.match(/^[-*]\s+(.+)$/);
  if (bullet) return { ordered: false, text: bullet[1] };

  const ordered = line.match(/^\d+\.\s+(.+)$/);
  if (ordered) return { ordered: true, text: ordered[1] };

  return null;
}

function parsePullQuote(chunk: string): ArticlePullQuoteBlock | null {
  const lines = chunk.split("\n");
  if (!lines.every((line) => line.startsWith("> "))) return null;

  const stripped = lines.map((line) => line.replace(/^>\s?/, ""));
  if (stripped.length === 0) return null;

  const lastLine = stripped[stripped.length - 1] ?? "";
  const attributionMatch = lastLine.match(ATTRIBUTION_PATTERN);

  if (attributionMatch && stripped.length > 1) {
    return {
      type: "pullquote",
      text: stripped.slice(0, -1).join("\n").trim(),
      attribution: attributionMatch[1].trim(),
    };
  }

  return {
    type: "pullquote",
    text: stripped.join("\n").trim(),
    attribution: "",
  };
}

function parseList(chunk: string): ArticleListBlock | null {
  const lines = chunk.split("\n").filter((line) => line.trim());
  if (lines.length === 0) return null;

  const parsed = lines.map(isListLine);
  if (parsed.some((line) => line === null)) return null;

  const items = parsed.map((line) => line!.text);
  const ordered = parsed[0]!.ordered;

  if (!parsed.every((line) => line!.ordered === ordered)) return null;

  return { type: "list", ordered, items };
}

function parseChunk(chunk: string): ArticleBlock | null {
  const trimmed = chunk.trim();
  if (!trimmed) return null;

  if (trimmed === "---") {
    return { type: "divider" };
  }

  const recipeMatch = trimmed.match(RECIPE_EMBED_PATTERN);
  if (recipeMatch) {
    return { type: "recipe-embed", slug: recipeMatch[1] };
  }

  const imageMatch = trimmed.match(IMAGE_PATTERN);
  if (imageMatch) {
    return { type: "image", alt: imageMatch[1], src: imageMatch[2] };
  }

  const lines = trimmed.split("\n");
  const firstLine = lines[0] ?? "";

  if (/^##\s+/.test(firstLine) && !/^###\s+/.test(firstLine) && lines.length === 1) {
    return { type: "heading", level: 2, text: firstLine.replace(/^##\s+/, "") };
  }

  if (/^###\s+/.test(firstLine) && lines.length === 1) {
    return { type: "heading", level: 3, text: firstLine.replace(/^###\s+/, "") };
  }

  if (lines.every((line) => line.startsWith("> "))) {
    return parsePullQuote(trimmed);
  }

  const list = parseList(trimmed);
  if (list) return list;

  return { type: "paragraph", text: trimmed };
}

export function parseArticleBlocks(markdown: string): ArticleBlock[] {
  const trimmed = markdown.trim();
  if (!trimmed) return [];

  return trimmed
    .split(/\n\n+/)
    .map(parseChunk)
    .filter((block): block is ArticleBlock => block !== null);
}

export function serializeArticleBlocks(blocks: ArticleBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return `${"#".repeat(block.level)} ${block.text.trim()}`;
        case "paragraph":
          return block.text.trim();
        case "image":
          return `![${block.alt}](${block.src})`;
        case "pullquote": {
          const quoteLines = block.text
            .split("\n")
            .map((line) => `> ${line}`)
            .join("\n");
          if (!block.attribution.trim()) return quoteLines;
          return `${quoteLines}\n> — ${block.attribution.trim()}`;
        }
        case "list":
          return block.items
            .map((item, index) =>
              block.ordered ? `${index + 1}. ${item.trim()}` : `- ${item.trim()}`
            )
            .join("\n");
        case "divider":
          return "---";
        case "recipe-embed":
          return `{{recipe:${block.slug}}}`;
      }
    })
    .filter((chunk) => chunk.trim())
    .join("\n\n")
    .trim();
}

export function articleReferencesRecipe(
  blocks: ArticleBlock[],
  relatedRecipes: string[],
  recipeSlug: string
): boolean {
  if (relatedRecipes.includes(recipeSlug)) return true;
  return blocks.some(
    (block) => block.type === "recipe-embed" && block.slug === recipeSlug
  );
}
