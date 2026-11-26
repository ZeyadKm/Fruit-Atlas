/** True for the build that is hosted as a claude.ai Artifact (no service worker, in-memory routing). */
export const IS_ARTIFACT = import.meta.env.VITE_TARGET === 'artifact';

interface DownloadsApi {
  save(req: { filename: string; data: string | Blob }): Promise<unknown>;
}

/** The Artifact viewer's `downloads` capability, or null outside an Artifact / when unavailable. */
export async function artifactDownloads(): Promise<DownloadsApi | null> {
  const claude = (window as unknown as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
  if (!claude?.use) return null;
  try {
    return (await claude.use('downloads')) as DownloadsApi | null;
  } catch {
    return null;
  }
}
