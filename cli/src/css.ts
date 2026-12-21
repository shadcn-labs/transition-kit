import type { CssObject } from "./registry.js";

export const toCss = (css: CssObject, depth = 0): string => {
  const indent = "  ".repeat(depth);
  return Object.entries(css)
    .map(([key, value]) => {
      if (typeof value === "string") {
        return `${indent}${key}: ${value};`;
      }
      const body = toCss(value, depth + 1);
      return body
        ? `${indent}${key} {\n${body}\n${indent}}`
        : `${indent}${key} {}`;
    })
    .join("\n");
};

const escape = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");

const markers = (name: string) => ({
  end: `/* end @transition-kit/${name} */`,
  start: `/* @transition-kit/${name} */`,
});

const separatorAfter = (stylesheet: string) => {
  if (stylesheet.length === 0 || stylesheet.endsWith("\n\n")) {
    return "";
  }
  return stylesheet.endsWith("\n") ? "\n" : "\n\n";
};

export type CssResult = "added" | "updated" | "unchanged" | "skipped";

export const mergeCss = (
  stylesheet: string,
  name: string,
  css: CssObject,
  overwrite: boolean
): { result: CssResult; stylesheet: string } => {
  const { start, end } = markers(name);
  const block = `${start}\n${toCss(css)}\n${end}`;
  const existing = new RegExp(`${escape(start)}[\\s\\S]*?${escape(end)}`);
  const match = stylesheet.match(existing);
  if (match) {
    if (match[0] === block) {
      return { result: "unchanged", stylesheet };
    }
    if (!overwrite) {
      return { result: "skipped", stylesheet };
    }
    return {
      result: "updated",
      stylesheet: stylesheet.replace(existing, () => block),
    };
  }
  const uncommented = stylesheet.replaceAll(/\/\*[\s\S]*?\*\//g, "");
  const keys = Object.keys(css);
  if (keys.length > 0 && keys.every((key) => uncommented.includes(key))) {
    return { result: "unchanged", stylesheet };
  }
  return {
    result: "added",
    stylesheet: `${stylesheet}${separatorAfter(stylesheet)}${block}\n`,
  };
};
