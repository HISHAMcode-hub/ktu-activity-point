// FR-5: accept only Google Drive file links, extract the file ID and rebuild
// a clean link. This only processes text. It never fetches the URL.
// This is friendly feedback in the browser. Dev A re-checks on the server.

export type DriveLinkResult =
  | { ok: true; fileId: string; cleanUrl: string }
  | { ok: false; message: string };

const ID_PATTERN = /^[A-Za-z0-9_-]{10,100}$/;

function fail(message: string): DriveLinkResult {
  return { ok: false, message };
}

export function parseDriveLink(input: string): DriveLinkResult {
  const text = input.trim();
  if (!text) {
    return fail("Paste the Google Drive link to your certificate.");
  }

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return fail("This does not look like a link. Copy it from the Share dialog in Google Drive.");
  }

  if (url.protocol !== "https:") {
    return fail("The link must start with https://");
  }
  if (url.username || url.password || url.port) {
    return fail("This link is not a normal Google Drive link.");
  }
  if (url.hostname === "docs.google.com") {
    return fail("Google Docs links are not accepted. Upload the certificate to Drive and share that file.");
  }
  if (url.hostname !== "drive.google.com") {
    return fail("Only Google Drive links (drive.google.com) are accepted.");
  }
  if (url.pathname.startsWith("/drive/folders/")) {
    return fail("This is a folder link. Share the certificate file itself.");
  }

  let id: string | null = null;
  const fileMatch = url.pathname.match(/^\/file\/d\/([^/]+)/);
  if (fileMatch) {
    id = fileMatch[1];
  } else if (url.pathname === "/open" || url.pathname === "/uc") {
    id = url.searchParams.get("id");
  }

  if (!id || !ID_PATTERN.test(id)) {
    return fail("Could not find a file in this link. Open the certificate in Drive and copy its Share link.");
  }

  return {
    ok: true,
    fileId: id,
    cleanUrl: `https://drive.google.com/file/d/${id}/view`,
  };
}
