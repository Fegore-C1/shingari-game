// Hands text or a link to the share sheet. Where there is none it is copied.
// Answers 'shared', 'copied', 'closed' or 'refused'.
export async function pass(data) {
  try {
    if (navigator.canShare?.(data)) {
      await navigator.share(data);
      return 'shared';
    }
  } catch (error) {
    if (error.name === 'AbortError') return 'closed';
  }
  try {
    await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join(' '));
    return 'copied';
  } catch { return 'refused'; }
}
