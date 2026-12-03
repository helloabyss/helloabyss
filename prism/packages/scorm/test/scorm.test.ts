import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildManifest, buildScormPackage, scriptSafeJson } from "../src";
import { goodAssessment, goodLesson } from "../../pedagogy-engine/test/fixtures";

const course = { identifier: "pub-1", title: "Reversing <safely> & well", assets: [goodLesson, goodAssessment], passMark: 0.8 };

describe("SCORM 1.2 packaging", () => {
  it("declares SCORM 1.2 with a single SCO and mastery score", () => {
    const m = buildManifest(course);
    expect(m).toContain("<schemaversion>1.2</schemaversion>");
    expect(m).toContain('adlcp:scormtype="sco"');
    expect(m).toContain("<adlcp:masteryscore>80</adlcp:masteryscore>");
    expect(m).toContain("Reversing &lt;safely&gt; &amp; well");
  });
  it("produces a zip with manifest at the root and every referenced file", async () => {
    const zip = await JSZip.loadAsync(await buildScormPackage(course));
    expect(Object.keys(zip.files).sort()).toEqual(["imsmanifest.xml", "index.html", "prism-runtime.js", "prism.css"]);
    const html = await zip.file("index.html")!.async("string");
    expect(html).toContain('id="prism-course"');
    const runtime = await zip.file("prism-runtime.js")!.async("string");
    expect(runtime).toContain("LMSInitialize");
    expect(runtime).not.toContain("innerHTML");
  });
  it("cannot be broken out of the JSON script tag", () => {
    const s = scriptSafeJson({ x: "</script><script>alert(1)</script>" });
    expect(s).not.toContain("</script>");
    expect(JSON.parse(s).x).toBe("</script><script>alert(1)</script>");
  });
});
