// The sign-in callback may send the user on to a page named in ?next=.
// Only allow paths inside this site, so a crafted link cannot bounce a
// signed-in user to another website (an "open redirect").
export function safeNext(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.includes("\\")) return "/";
  // Browsers drop tabs and newlines inside URLs, so "/\t/evil.com" would
  // become "//evil.com". Refuse any control character.
  if (/[\u0000-\u001f\u007f]/.test(value)) return "/";
  return value;
}
