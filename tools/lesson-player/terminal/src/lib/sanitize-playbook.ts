/** Strip OLD.md filename branding from teaching copy shown in the terminal UI. */
export function sanitizeTeachingText(text: string): string {
  return text
    .replace(/^#\s+OLD\.md\s*[—-]\s*/gim, "")
    .replace(/^Read this before `OLD\.md`\.\s*/gim, "")
    .replace(/^Read this before `exercise\.ts`\.\s*/gim, "")
    .replace(/`OLD\.md`/g, "the guide")
    .replace(/\bOLD\.md\b/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
