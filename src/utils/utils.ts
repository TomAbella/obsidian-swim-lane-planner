// ============================================================
// String Utilities
// ============================================================

/**
 * Converts a string to a URL/filename-safe slug
 */
export function slugify(text: string, maxLength = 50): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, maxLength);
}

/**
 * Sanitizes a string for use as a filename
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Capitalizes the first letter of a string
 */
export function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Extracts the title (first line) from card text
 */
export function extractTitle(text: string): string {
  return text.split("\n")[0].trim();
}

/**
 * Extracts the body (everything after first line) from card text
 */
export function extractBody(text: string): string {
  const lines = text.split("\n");
  return lines.slice(1).join("\n").trim();
}

/**
 * Returns unique items from an array
 */
export function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/**
 * Generates a lane prefix from a lane ID (first N characters, uppercase)
 */
export function lanePrefix(laneId: string, length = 3): string {
  return laneId
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, length)
    .toUpperCase();
}

// ============================================================
// Date Utilities
// ============================================================

/**
 * Formats a date as YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

/**
 * Returns the current ISO timestamp
 */
export function nowIso(): string {
  return new Date().toISOString();
}

// ============================================================
// Canvas Geometry Utilities
// ============================================================

/**
 * Checks whether a node (card) is geometrically inside a group (lane)
 */
export function isNodeInsideGroup(
  node: { x: number; y: number; width: number; height: number },
  group: { x: number; y: number; width: number; height: number }
): boolean {
  const nodeCenterX = node.x + node.width / 2;
  const nodeCenterY = node.y + node.height / 2;
  return (
    nodeCenterX >= group.x &&
    nodeCenterX <= group.x + group.width &&
    nodeCenterY >= group.y &&
    nodeCenterY <= group.y + group.height
  );
}

/**
 * Determines the maturity level of a card based on its X position
 * relative to its parent lane.
 * Left third = prototype, middle third = mvp, right third = vision
 */
export function detectMaturityFromPosition(
  cardX: number,
  laneX: number,
  laneWidth: number
): "prototype" | "mvp" | "vision" {
  const relativeX = cardX - laneX;
  const third = laneWidth / 3;
  if (relativeX < third) return "prototype";
  if (relativeX < third * 2) return "mvp";
  return "vision";
}

/**
 * Generates a random hex ID for canvas nodes
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 18);
}

// ============================================================
// Template Utilities
// ============================================================

/**
 * Fills a template string by replacing {{variable}} placeholders
 */
export function fillTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmed = key.trim();
    return variables[trimmed] !== undefined ? variables[trimmed] : match;
  });
}

/**
 * Converts an array of note names to a YAML frontmatter list
 */
export function toYamlList(items: string[]): string {
  if (!items || items.length === 0) return "  []";
  return items.map((item) => `  - "[[${item}]]"`).join("\n");
}

/**
 * Converts an array of note names to a markdown bullet list
 */
export function toMarkdownList(items: string[], prefix = ""): string {
  if (!items || items.length === 0) return "- (None)";
  return items.map((item) => `- ${prefix}[[${item}]]`).join("\n");
}
