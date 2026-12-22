import { describe, it, expect } from "vitest";
import { parseDriveLink } from "./drive-link";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
const CLEAN = `https://drive.google.com/file/d/${ID}/view`;

describe("parseDriveLink: accepted links", () => {
  it("accepts a normal file link and drops extra parameters", () => {
    const r = parseDriveLink(`https://drive.google.com/file/d/${ID}/view?usp=sharing`);
    expect(r).toEqual({ ok: true, fileId: ID, cleanUrl: CLEAN });
  });

  it("accepts an open?id= link", () => {
    const r = parseDriveLink(`https://drive.google.com/open?id=${ID}`);
    expect(r).toEqual({ ok: true, fileId: ID, cleanUrl: CLEAN });
  });

  it("accepts a uc?id= link", () => {
    const r = parseDriveLink(`https://drive.google.com/uc?id=${ID}&export=download`);
    expect(r).toEqual({ ok: true, fileId: ID, cleanUrl: CLEAN });
  });

  it("trims spaces around the link", () => {
    const r = parseDriveLink(`   https://drive.google.com/file/d/${ID}/view  `);
    expect(r.ok).toBe(true);
  });
});

describe("parseDriveLink: rejected links", () => {
  it("rejects empty input", () => {
    expect(parseDriveLink("").ok).toBe(false);
    expect(parseDriveLink("   ").ok).toBe(false);
  });

  it("rejects text that is not a URL", () => {
    expect(parseDriveLink("hello").ok).toBe(false);
  });

  it("rejects http", () => {
    expect(parseDriveLink(`http://drive.google.com/file/d/${ID}/view`).ok).toBe(false);
  });

  it("rejects a lookalike host that starts with drive.google.com", () => {
    expect(parseDriveLink(`https://drive.google.com.evil.com/file/d/${ID}/view`).ok).toBe(false);
  });

  it("rejects drive.google.com used only as a path", () => {
    expect(parseDriveLink(`https://evil.com/drive.google.com/file/d/${ID}/view`).ok).toBe(false);
  });

  it("rejects the user-info trick", () => {
    expect(parseDriveLink(`https://drive.google.com@evil.com/file/d/${ID}/view`).ok).toBe(false);
    expect(parseDriveLink(`https://evil.com@drive.google.com/file/d/${ID}/view`).ok).toBe(false);
  });

  it("rejects a custom port", () => {
    expect(parseDriveLink(`https://drive.google.com:8443/file/d/${ID}/view`).ok).toBe(false);
  });

  it("rejects a folder link with a helpful message", () => {
    const r = parseDriveLink(`https://drive.google.com/drive/folders/${ID}`);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message.toLowerCase()).toContain("folder");
  });

  it("rejects a Google Docs link", () => {
    expect(parseDriveLink(`https://docs.google.com/document/d/${ID}/edit`).ok).toBe(false);
  });

  it("rejects an ID with odd characters", () => {
    expect(parseDriveLink("https://drive.google.com/file/d/abc<script>alert1/view").ok).toBe(false);
  });

  it("rejects an ID that is too short", () => {
    expect(parseDriveLink("https://drive.google.com/file/d/abc/view").ok).toBe(false);
  });

  it("rejects a Drive link with no file in it", () => {
    expect(parseDriveLink("https://drive.google.com/").ok).toBe(false);
  });
});
