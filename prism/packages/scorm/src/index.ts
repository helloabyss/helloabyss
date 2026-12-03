import JSZip from "jszip";
import { LearningAsset } from "@prism/pedagogy-engine";
import { RUNTIME_CSS, RUNTIME_JS } from "./runtime";

export interface ScormCourse {
  identifier: string; // stable, e.g. publication id
  title: string;
  assets: LearningAsset[];
  passMark: number; // 0..1
  organization?: string;
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** JSON safe to embed inside <script type="application/json">. */
export const scriptSafeJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const ident = (s: string) => s.replace(/[^A-Za-z0-9_.-]/g, "_");

export function buildManifest(c: ScormCourse): string {
  const id = ident(c.identifier);
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="PRISM_${id}" version="1.0"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="ORG_${id}">
    <organization identifier="ORG_${id}">
      <title>${xmlEscape(c.organization ?? c.title)}</title>
      <item identifier="ITEM_${id}" identifierref="RES_${id}" isvisible="true">
        <title>${xmlEscape(c.title)}</title>
        <adlcp:masteryscore>${Math.round(c.passMark * 100)}</adlcp:masteryscore>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_${id}" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
      <file href="prism-runtime.js"/>
      <file href="prism.css"/>
    </resource>
  </resources>
</manifest>
`;
}

export function buildIndexHtml(c: ScormCourse): string {
  const itemCount = c.assets.reduce(
    (n, a) => n + (a.kind === "assessment" ? a.items.length : a.blocks.filter((b) => b.type === "question").length),
    0,
  );
  const payload = { title: c.title, passMark: c.passMark, itemCount, assets: c.assets };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${xmlEscape(c.title)}</title>
<link rel="stylesheet" href="prism.css">
</head>
<body>
<main id="app" aria-live="polite"></main>
<script type="application/json" id="prism-course">${scriptSafeJson(payload)}</script>
<script src="prism-runtime.js"></script>
</body>
</html>
`;
}

/** Builds a SCORM 1.2 content package (single SCO) as a zip buffer. */
export async function buildScormPackage(course: ScormCourse): Promise<Buffer> {
  const assets = course.assets.map((a) => LearningAsset.parse(a));
  const c = { ...course, assets };
  const zip = new JSZip();
  zip.file("imsmanifest.xml", buildManifest(c));
  zip.file("index.html", buildIndexHtml(c));
  zip.file("prism-runtime.js", RUNTIME_JS);
  zip.file("prism.css", RUNTIME_CSS);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
