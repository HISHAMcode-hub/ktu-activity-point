import { describe, expect, it } from "vitest";
import { parseDriveLink } from "./drive-link";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz_-0123"; // 33 chars
const CLEAN = `https://drive.google.com/file/d/${ID}/view`;

describe("parseDriveLink: valid links", () => {
  const valid = [
    `https://drive.google.com/file/d/${ID}/view`,
    `https://drive.google.com/file/d/${ID}/view?usp=sharing`,
    `https://drive.google.com/file/d/${ID}/view/`,
    `https://drive.google.com/file/d/${ID}/edit`,
    `https://drive.google.com/file/d/${ID}/preview`,
    `https://drive.google.com/file/d/${ID}`,
    `https://drive.google.com/file/u/0/d/${ID}/view`,
    `https://drive.google.com/open?id=${ID}`,
    `https://drive.google.com/uc?id=${ID}&export=download`,
    `  https://drive.google.com/file/d/${ID}/view  `,
  ];

  it.each(valid)("accepts %s", (link) => {
    expect(parseDriveLink(link)).toEqual({ ok: true, fileId: ID, cleanUrl: CLEAN });
  });
});

describe("parseDriveLink: rejections", () => {
  const cases: [string, string][] = [
    ["", "empty"],
    ["   ", "empty"],
    ["not a url", "invalid_url"],
    [`http://drive.google.com/file/d/${ID}/view`, "not_https"],
    ["javascript:alert(1)", "not_https"],
    ["data:text/html,<script>alert(1)</script>", "not_https"],
    [`https://drive.google.com.evil.com/file/d/${ID}/view`, "not_drive"],
    [`https://evil.com/?u=https://drive.google.com/file/d/${ID}/view`, "not_drive"],
    [`https://drive.google.com@evil.com/file/d/${ID}/view`, "not_drive"],
    [`https://user:pw@drive.google.com/file/d/${ID}/view`, "not_drive"],
    [`https://drive.google.com:8443/file/d/${ID}/view`, "not_drive"],
    [`https://docs.google.com/document/d/${ID}/edit`, "not_drive"],
    [`https://notdrive.google.com/file/d/${ID}/view`, "not_drive"],
    [`https://drive.google.com/drive/folders/${ID}`, "folder"],
    [`https://drive.google.com/drive/u/0/folders/${ID}`, "folder"],
    ["https://drive.google.com/", "no_file_id"],
    ["https://drive.google.com/open", "no_file_id"],
    [`https://drive.google.com/open?id=${ID}&id=${ID}`, "no_file_id"],
    ["https://drive.google.com/file/d/short/view", "bad_id"],
    ["https://drive.google.com/file/d/abc$%^&abc$%^&abc$%^&abc/view", "bad_id"],
    ["https://drive.google.com/file/d/aaaaaaaaaaaaaaaaaaaa<script>/view", "bad_id"],
  ];

  it.each(cases)("rejects %s as %s", (link, reason) => {
    expect(parseDriveLink(link)).toEqual({ ok: false, reason });
  });

  it("rejects very long input", () => {
    const long = `https://drive.google.com/file/d/${"a".repeat(5000)}/view`;
    expect(parseDriveLink(long)).toEqual({ ok: false, reason: "too_long" });
  });

  it("never returns the student's original string", () => {
    const r = parseDriveLink(`https://drive.google.com/file/d/${ID}/view?usp=sharing&x=1`);
    expect(r.ok && r.cleanUrl).toBe(CLEAN);
  });
});