// Pure ES module for AI Artifact HTML unwrapping, shell auto-completion,
// external network detection, and metadata extraction (browser + Node test compatible).

const EXTERNAL_URL_REGEX = /\bhttps?:\/\/[^\s"'<>`)]+/gi;

const SAFE_NAMESPACE_PREFIXES = [
  "http://www.w3.org/2000/svg",
  "http://www.w3.org/1999/xhtml",
  "http://www.w3.org/1999/xlink",
  "http://www.w3.org/1998/Math/MathML",
  "http://www.w3.org/TR/",
];

export function detectExternalNetworkUrls(html) {
  const source = String(html ?? "");
  // Strip HTML comments before scanning for external URLs
  const withoutComments = source.replace(/<!--[\s\S]*?-->/g, "");
  const matches = withoutComments.match(EXTERNAL_URL_REGEX) || [];
  const urls = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;]+$/, "");
    if (SAFE_NAMESPACE_PREFIXES.some((ns) => cleaned.startsWith(ns))) {
      continue;
    }
    if (!urls.includes(cleaned)) {
      urls.push(cleaned);
    }
  }
  return urls;
}

export function unwrapAiHtmlArtifact(raw) {
  const input = String(raw ?? "");
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      html: "",
      strippedFence: false,
      wrappedShell: false,
      changed: false,
      hasExternalNetwork: false,
      externalUrls: [],
      warnings: [],
    };
  }

  let extracted = trimmed;
  let strippedFence = false;

  // 1. Check for ```html ... ``` or ```htm ... ``` or generic ``` ... ``` fences
  const fenceRegex = /```(?:html?|xml|svg|javascript|js|css)?\s*\r?\n([\s\S]*?)```/gi;
  const fenceMatches = [...trimmed.matchAll(fenceRegex)];
  if (fenceMatches.length > 0) {
    // Pick the best match: prefer one containing HTML tags, or the longest block
    const htmlMatch =
      fenceMatches.find((m) =>
        /<(?:!doctype|html|head|body|canvas|svg|script|style|div|main|section)\b/i.test(
          m[1],
        ),
      ) ||
      fenceMatches.reduce((best, cur) =>
        cur[1].length > best[1].length ? cur : best,
      );
    extracted = htmlMatch[1].trim();
    strippedFence = true;
  } else {
    // 2. If user pasted an unclosed ```html fence or LLM conversational preamble/postamble around <!DOCTYPE html>...</html>
    const unclosedFence = trimmed.match(/^```(?:html?|xml)?\s*\r?\n([\s\S]+)$/i);
    if (unclosedFence) {
      extracted = unclosedFence[1].replace(/```\s*$/, "").trim();
      strippedFence = true;
    } else {
      const docStart = trimmed.search(/<!doctype\s+html\b|<html\b/i);
      const docEndMatch = trimmed.match(/<\/html\s*>/i);
      if (docStart >= 0 && docEndMatch) {
        const docEnd = docEndMatch.index + docEndMatch[0].length;
        if (docStart > 0 || docEnd < trimmed.length) {
          extracted = trimmed.slice(docStart, docEnd).trim();
          strippedFence = true;
        }
      }
    }
  }

  // 3. Determine whether we need to wrap a partial fragment (<canvas>, <script>, <style>, <svg>, <div>, or bare JS) in a <!DOCTYPE html> shell
  let wrappedShell = false;
  const hasDoctypeOrHtml = /<(?:!doctype\s+html|html)\b/i.test(extracted);

  if (!hasDoctypeOrHtml) {
    wrappedShell = true;
    const hasTag = /<(?:head|body|canvas|svg|script|style|div|main|section|header|footer|form|table|h[1-6]|p|button|input)\b/i.test(
      extracted,
    );
    if (hasTag) {
      const hasBody = /<body\b/i.test(extracted);
      const hasTitle = /<title\b/i.test(extracted);
      const defaultStyle = `<style>html,body{margin:0;padding:0;width:100%;height:100%;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;}</style>`;
      if (hasBody) {
        extracted = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${hasTitle ? "" : "<title>AI HTML5 Creation</title>\n"}</head>\n${extracted}\n</html>`;
      } else {
        extracted = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${hasTitle ? "" : "<title>AI HTML5 Creation</title>\n"}${/<style\b/i.test(extracted) ? "" : defaultStyle + "\n"}</head>\n<body>\n${extracted}\n</body>\n</html>`;
      }
    } else {
      // Bare JavaScript / Canvas snippet fallback
      extracted = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>AI Canvas Creation</title>\n<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0f172a;color:#f8fafc;font-family:system-ui,sans-serif;}canvas{display:block;width:100%;height:100%;}</style>\n</head>\n<body>\n<canvas id="canvas"></canvas>\n<script>\n${extracted}\n</script>\n</body>\n</html>`;
    }
  } else if (!/^\s*<!doctype\s+html/i.test(extracted)) {
    extracted = `<!DOCTYPE html>\n${extracted}`;
    wrappedShell = true;
  }

  const externalUrls = detectExternalNetworkUrls(extracted);
  const hasExternalNetwork = externalUrls.length > 0;
  const warnings = [];
  if (hasExternalNetwork) {
    warnings.push(
      `Detected ${externalUrls.length} external http(s):// reference(s). Note: OneHTML's isolated sandbox enforces connect-src 'none' and blocks external CDN scripts/fetch calls for zero-trust security.`,
    );
  }

  return {
    html: extracted,
    strippedFence,
    wrappedShell,
    changed: extracted !== trimmed,
    hasExternalNetwork,
    externalUrls,
    warnings,
  };
}

function decodeBasicEntities(str) {
  return String(str ?? "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractWorkMetaFromHtml(html) {
  const source = String(html ?? "");

  // 1. Extract <title> or fallback to first <h1>
  let title = "";
  const titleMatch = source.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    title = decodeBasicEntities(titleMatch[1].replace(/<[^>]+>/g, ""));
  }
  if (!title || /^(?:Document|Untitled|New HTML Document|AI HTML5 Creation|AI Canvas Creation)$/i.test(title)) {
    const h1Match = source.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1Match) {
      const h1Text = decodeBasicEntities(h1Match[1].replace(/<[^>]+>/g, ""));
      if (h1Text) title = h1Text;
    }
  }
  title = title.slice(0, 80);

  // 2. Extract <meta name="description" content="..."> or og:description or first <p>
  let description = "";
  const metaDescMatch =
    source.match(
      /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i,
    ) ||
    source.match(
      /<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i,
    ) ||
    source.match(
      /<meta\s+[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["'][^>]*>/i,
    );
  if (metaDescMatch) {
    description = decodeBasicEntities(metaDescMatch[1]);
  }
  if (!description || description.length < 10) {
    const pMatch = source.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    if (pMatch) {
      const pText = decodeBasicEntities(pMatch[1].replace(/<[^>]+>/g, ""));
      if (pText.length >= 10) {
        description = pText;
      }
    }
  }
  if (!description || description.length < 10) {
    if (title) {
      description = `${title} — an interactive single-file HTML5 creation running in OneHTML's isolated sandbox.`;
    } else {
      description =
        "An interactive single-file HTML5 creation running inside OneHTML's zero-trust sandbox.";
    }
  }
  description = description.slice(0, 600);

  // 3. Infer category ("game" | "visual" | "tool")
  const textSignal = `${title} ${description}`.toLowerCase();
  const codeSignal = source.slice(0, 40000).toLowerCase();

  let category = "visual";
  const gameScore =
    (/\b(game|arcade|score|highscore|level|player|enemy|enemies|bullet|shoot|shooter|jump|paddle|ball|tetris|roguelike|dungeon|puzzle|chess|tactics|mech|pinball|gameover|game over|lives|hp|mana|boss)\b/i.test(
      textSignal,
    )
      ? 3
      : 0) +
    (/\b(gameover|highscore|playerx|playery|enemies|bullets|score\s*[+=]|keydown|arrowleft|arrowright|wasd)\b/i.test(
      codeSignal,
    )
      ? 2
      : 0);

  const toolScore =
    (/\b(tool|utility|workbench|converter|formatter|editor|generator|calculator|debugger|inspector|diff|cron|jwt|regex|json|csv|sql|markdown|mindmap|mermaid|diagram|chart|table|clipboard|export)\b/i.test(
      textSignal,
    )
      ? 3
      : 0) +
    (/<(?:textarea|select|table|form)\b/i.test(codeSignal) ? 2 : 0);

  const visualScore =
    (/\b(simulation|shader|webgl|particle|fluid|fractal|visualizer|constellation|automata|physics|wave|galaxy|solar|3d|canvas|animation|generative)\b/i.test(
      textSignal,
    )
      ? 3
      : 0) +
    (/\b(requestanimationframe|getcontext\(['"](?:2d|webgl)|gl_fragcolor|three\.|\bcanvas\b)\b/i.test(
      codeSignal,
    )
      ? 1
      : 0);

  if (gameScore >= toolScore && gameScore > visualScore && gameScore >= 2) {
    category = "game";
  } else if (toolScore > gameScore && toolScore >= visualScore && toolScore >= 2) {
    category = "tool";
  } else {
    category = "visual";
  }

  return {
    title,
    description,
    category,
  };
}
