import path from "path";

/** Évite que Turbopack trace tout le dépôt via `path.join(process.cwd(), …)`. */
export function cwdPath(...segments: string[]): string {
  return path.join(/* turbopackIgnore: true */ process.cwd(), ...segments);
}

export function pathRelativeToCwd(absolutePath: string): string {
  return path
    .relative(/* turbopackIgnore: true */ process.cwd(), absolutePath)
    .replace(/\\/g, "/");
}

export function uploadDirSegments(relativeDir: string): string[] {
  return relativeDir.split(/[/\\]/).filter(Boolean);
}

export function sanitizeUploadSegment(segment: string): string {
  const cleaned = segment.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.slice(0, 200) || "_";
}

export function resolveUploadRoot(
  envOverride: string | undefined,
  defaultRelativeDir: string,
): string {
  const relative = envOverride?.trim() || defaultRelativeDir;
  return cwdPath(...uploadDirSegments(relative));
}

/** Joint des segments sous une racine absolue déjà résolue. */
export function underUploadRoot(root: string, ...segments: string[]): string {
  return path.join(/* turbopackIgnore: true */ root, ...segments);
}

export function normalizeUploadRelative(relative: string): string | null {
  const normalized = path.normalize(relative).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.includes("..")) return null;
  return normalized;
}
