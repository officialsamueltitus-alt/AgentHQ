// Copies text, returning whether it worked. Uses the Clipboard API when there is one, and
// otherwise the older selection-based copy, set up the way iOS Safari needs (a read-only
// field selected with a Range and setSelectionRange; select() alone does nothing on iOS).
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy copy
  }
  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.left = '0';
    field.style.opacity = '0';
    field.style.fontSize = '16px'; // no zoom on iOS while it's briefly focused
    document.body.appendChild(field);
    const range = document.createRange();
    range.selectNodeContents(field);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    field.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    selection?.removeAllRanges();
    field.remove();
    return ok;
  } catch {
    return false;
  }
}
