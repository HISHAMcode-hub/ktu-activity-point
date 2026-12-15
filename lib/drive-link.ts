export type DriveLinkError =
  | "empty"
  | "too_long"
  | "invalid_url"
  | "not_https"
  | "not_drive"
  | "folder"
  | "no_file_id"
  | "bad_id";

export type DriveLinkResult =
  | { ok: true; fileId: string; cleanUrl: string }
  | { ok: false; reason: DriveLinkError };

const DRIVE_HOST = "drive.google.com";
const MAX_INPUT_LENGTH = 2048;
// Drive file IDs are URL-safe base64-like strings, typically 25-44 chars.
const ID_PATTERN = /^[A-Za-z0-9_-]{20,100}$/;
// /file/d/<id>, /file/d/<id>/view|edit|preview, optional /u/0/ and trailing slash
const FILE_PATH = /^\/file\/(?:u\/\d+\/)?d\/([^/]+)(?:\/(?:view|edit|preview))?\/?$/;

const fail = (reason: DriveLinkError): DriveLinkResult => ({ ok: false, reason });

/**
 * Validates a Google Drive file link and rebuilds a clean one.
 * Pure string/URL parsing only. It NEVER fetches the URL (FR-5).
 */
export function parseDriveLink(input: string): DriveLinkResult {
  const raw = (input ?? "").trim();
  if (!raw) return fail("empty");
  if (raw.length > MAX_INPUT_LENGTH) return fail("too_long");

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail("invalid_url");
  }

  if (url.protocol !== "https:") return fail("not_https");
  // Exact host match; rejects lookalikes and user@host tricks.
  if (url.hostname !== DRIVE_HOST) return fail("not_drive");
  if (url.username || url.password || url.port) return fail("not_drive");

  const path = url.pathname;

  if (path.includes("/folders")) return fail("folder");

  let fileId: string | null = null;

  const fileMatch = path.match(FILE_PATH);
  if (fileMatch) {
    fileId = fileMatch[1];
  } else if (path === "/open" || path === "/open/" || path === "/uc" || path === "/uc/") {
    const ids = url.searchParams.getAll("id");
    if (ids.length === 1) fileId = ids[0];
  }

  if (!fileId) return fail("no_file_id");
  if (!ID_PATTERN.test(fileId)) return fail("bad_id");

  return {
    ok: true,
    fileId,
    cleanUrl: `https://${DRIVE_HOST}/file/d/${fileId}/view`,
  };
}

/** Student-facing messages for the form. */
export const DRIVE_LINK_MESSAGES: Record<DriveLinkError, string> = {
  empty: "Paste the Google Drive link to your certificate.",
  too_long: "That link is too long. Paste only the Drive link.",
  invalid_url: "That doesn't look like a valid link.",
  not_https: "The link must start with https://",
  not_drive: "Only Google Drive links (drive.google.com) are accepted.",
  folder: "That is a folder link. Share the single certificate file instead.",
  no_file_id: "Couldn't find a file in that link. Use Share, then Copy link on the file.",
  bad_id: "The file ID in that link looks invalid. Copy the link again from Drive.",
};
