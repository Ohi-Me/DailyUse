import { describe, expect, it } from "vitest";
import { strToU8, unzipSync, zipSync } from "fflate";
import {
  columnIndex, columnName, dateStyleIndexes, decodeXml, epubPackagePath, epubSpine, excelDate, htmlToText, odtText,
  pptxSlideText, rtfToText, sharedStrings, sheetRows, slideOrder, toCsv, workbookSheets, xlsxParts,
} from "@/engines/document/office";

describe("xml helpers", () => {
  it("decodes named and numeric entities", () => {
    expect(decodeXml("a &amp; b &lt;c&gt; &#233; &#x1F600; &bogus;")).toBe("a & b <c> é 😀 &bogus;");
  });
  it("maps column letters both ways", () => {
    expect(columnIndex("A1")).toBe(0);
    expect(columnIndex("AB12")).toBe(27);
    expect(columnName(0)).toBe("A");
    expect(columnName(27)).toBe("AB");
    expect(columnName(701)).toBe("ZZ");
    expect(columnName(702)).toBe("AAA");
  });
});

describe("odt and pptx", () => {
  it("reads ODT paragraphs, headings, tabs and spaces", () => {
    const xml = `<office:document-content><office:body><office:text><text:h text:outline-level="1">Title</text:h><text:p>a<text:tab/>b<text:s text:c="3"/>c</text:p><text:p/><text:p>Tom &amp; Jerry<text:line-break/>next</text:p></office:text></office:body></office:document-content>`;
    expect(odtText(xml)).toBe("Title\na\tb   c\n\nTom & Jerry\nnext");
  });
  it("reads slide paragraphs and orders slides numerically", () => {
    const xml = `<p:sld><a:p><a:r><a:t>Hello </a:t></a:r><a:r><a:t>world</a:t></a:r></a:p><a:p><a:pPr lvl="1"/><a:r><a:t>Point &lt;1&gt;</a:t></a:r></a:p><a:p></a:p></p:sld>`;
    expect(pptxSlideText(xml)).toBe("Hello world\nPoint <1>");
    expect(slideOrder(["ppt/slides/slide10.xml", "ppt/slides/slide2.xml", "ppt/slides/_rels/slide1.xml.rels", "ppt/slides/slide1.xml"])).toEqual(["ppt/slides/slide1.xml", "ppt/slides/slide2.xml", "ppt/slides/slide10.xml"]);
  });
});

describe("xlsx reading", () => {
  const shared = sharedStrings(`<sst><si><t>Name</t></si><si><r><t>Rich </t></r><r><t xml:space="preserve">text</t></r></si><si><t>Ünï &amp; co</t></si></sst>`);
  it("joins rich-text shared strings", () => expect(shared).toEqual(["Name", "Rich text", "Ünï & co"]));
  it("keeps column positions and fills skipped rows", () => {
    const xml = `<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3"><c r="B3"><v>42.5</v></c><c r="C3" t="b"><v>1</v></c><c r="D3" t="inlineStr"><is><t>inline</t></is></c><c r="E3" s="1"><v>45658</v></c></row></sheetData>`;
    expect(sheetRows(xml, shared, new Set([1]))).toEqual([["Name", "", "Rich text"], [], ["", "42.5", "TRUE", "inline", "2025-01-01"]]);
  });
  it("finds date styles, built-in and custom", () => {
    const styles = `<numFmts><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.00&quot;kg&quot;"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="165"/><xf numFmtId="164"/></cellXfs>`;
    expect([...dateStyleIndexes(styles)]).toEqual([1, 3]);
    expect(excelDate(45658.5)).toBe("2025-01-01 12:00");
  });
  it("resolves sheet names to paths in tab order", () => {
    const wb = `<workbook><sheets><sheet name="Sales &amp; Ops" sheetId="1" r:id="rId2"/><sheet name="Raw" sheetId="2" r:id="rId1"/></sheets></workbook>`;
    const rels = `<Relationships><Relationship Id="rId1" Target="worksheets/sheet2.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet1.xml"/></Relationships>`;
    expect(workbookSheets(wb, rels)).toEqual([{ name: "Sales & Ops", path: "xl/worksheets/sheet1.xml" }, { name: "Raw", path: "xl/worksheets/sheet2.xml" }]);
  });
});

describe("xlsx writing", () => {
  it("round-trips through the reader, keeping numbers, text and leading zeros", () => {
    const parts = xlsxParts([{ name: "Data/1", rows: [["Id", "Name", "Score"], ["007", "Asha & co", "91.5"], ["8", "<Liam>", ""]] }, { name: "data/1", rows: [["x"]] }], { header: true });
    const zip = unzipSync(zipSync(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, strToU8(v)]))));
    const text = (p: string) => new TextDecoder().decode(zip[p]);
    const sheets = workbookSheets(text("xl/workbook.xml"), text("xl/_rels/workbook.xml.rels"));
    expect(sheets.map((s) => s.name)).toEqual(["Data 1", "data 1 2"]);
    expect(sheetRows(text(sheets[0].path), [])).toEqual([["Id", "Name", "Score"], ["007", "Asha & co", "91.5"], ["8", "<Liam>"]]);
    expect(text(sheets[0].path)).toContain('<c r="C2"><v>91.5</v></c>');
    expect(text(sheets[0].path)).toContain('state="frozen"');
  });
  it("writes CSV with quoting only where needed", () => {
    expect(toCsv([["a", "b,c", 'say "hi"'], ["line\nbreak", " pad", "x"]])).toBe('a,"b,c","say ""hi"""\r\n"line\nbreak"," pad",x');
  });
});

describe("epub and html", () => {
  it("follows the spine in order and resolves relative paths", () => {
    expect(epubPackagePath(`<container><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`)).toBe("OEBPS/content.opf");
    const opf = `<package><metadata><dc:title>My Book</dc:title><dc:creator id="a">A. Writer</dc:creator></metadata><manifest><item id="c2" href="text/ch%202.xhtml"/><item id="c1" href="text/ch1.xhtml"/><item id="css" href="../style.css"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`;
    expect(epubSpine(opf, "OEBPS/content.opf")).toEqual({ title: "My Book", author: "A. Writer", files: ["OEBPS/text/ch1.xhtml", "OEBPS/text/ch 2.xhtml"] });
  });
  it("turns HTML into readable text", () => {
    expect(htmlToText(`<html><head><title>x</title></head><body><h1>Hi</h1><p>One &amp; <b>two</b></p><script>alert(1)</script><ul><li>a</li><li>b</li></ul></body></html>`)).toBe("Hi\n\nOne & two\n\n• a\n• b");
  });
});

describe("rtf", () => {
  it("extracts text, code-page bytes, Unicode and skips tables", () => {
    const rtf = String.raw`{\rtf1\ansi\deff0{\fonttbl{\f0 Times;}}{\colortbl;\red0\green0\blue0;}{\*\generator Test;}\f0\fs24 Caf\'e9 na\'efve\par {\b Bold} and EURO euro\tab tab\par Price \{x\} \\ done\emdash ok}`;
    expect(rtfToText(rtf.replace("EURO", "\\u8364?"))).toBe("Café naïve\nBold and € euro\ttab\nPrice {x} \\ done—ok");
  });
  it("rejects non-RTF input", () => expect(() => rtfToText("hello")).toThrow());
});
