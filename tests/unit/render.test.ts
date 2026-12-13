/** Server-render smoke tests: every tool UI must render without browser APIs, as it does when prerendered. */
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ToolProps } from "@/tool-ui/params";
import Base64Tool from "@/tool-ui/tools/base64";
import CaseConverter from "@/tool-ui/tools/case-converter";
import CompressImage from "@/tool-ui/tools/compress-image";
import Emi from "@/tool-ui/tools/emi";
import JsonFormatter from "@/tool-ui/tools/json-formatter";
import Length from "@/tool-ui/tools/length";
import MergePdf from "@/tool-ui/tools/merge-pdf";
import PasswordGenerator from "@/tool-ui/tools/password-generator";
import Percentage from "@/tool-ui/tools/percentage";
import QrGenerator from "@/tool-ui/tools/qr-generator";
import ResizeImage from "@/tool-ui/tools/resize-image";
import WordCounter from "@/tool-ui/tools/word-counter";
import Calculator from "@/tool-ui/templates/calculator";
import UnitConverter from "@/tool-ui/templates/unit-converter";
import TextTool from "@/tool-ui/templates/text-tool";
import { TEMPLATE_TOOL_IDS } from "@/tool-ui/template-ids";

const render = (Tool: ComponentType<ToolProps>, params: Record<string, string> = {}) =>
  renderToStaticMarkup(createElement(Tool, { params, toolId: "test.tool" }));

describe("tool UIs render on the server", () => {
  it.each([
    ["base64", Base64Tool],
    ["case-converter", CaseConverter],
    ["compress-image", CompressImage],
    ["emi", Emi],
    ["json-formatter", JsonFormatter],
    ["length", Length],
    ["merge-pdf", MergePdf],
    ["password-generator", PasswordGenerator],
    ["percentage", Percentage],
    ["qr-generator", QrGenerator],
    ["resize-image", ResizeImage],
    ["word-counter", WordCounter],
  ] as [string, ComponentType<ToolProps>][])("%s", (_, Tool) => {
    expect(render(Tool).length).toBeGreaterThan(100);
  });

  it.each(TEMPLATE_TOOL_IDS.calc.map((id) => [id]))("calculator %s", (id) => {
    const html = renderToStaticMarkup(createElement(Calculator, { params: {}, toolId: id }));
    expect(html.length).toBeGreaterThan(100);
    expect(html).not.toMatch(/>undefined<|>NaN</);
  });
});

describe("URL presets", () => {
  it("fills the compress target from ?target=", () => {
    expect(render(CompressImage, { target: "50kb" })).toContain('value="50"');
    expect(render(CompressImage, { target: "1mb" })).toContain('value="1024"');
  });
  it("fills the resize width or percentage", () => {
    expect(render(ResizeImage, { width: "1080" })).toContain('value="1080"');
    expect(render(ResizeImage, { percent: "25" })).toContain('value="25"');
  });
  it("converts between the units in ?from= and ?to=", () => {
    expect(render(Length, { from: "ft", to: "m" })).toContain('value="0.3048"');
  });
  it("ignores unknown units", () => {
    expect(render(Length, { from: "parsec", to: "x" })).toContain('value="0.393700787402"');
  });
});

describe("static output", () => {
  it("never bakes a password into the prerendered page", () => {
    expect(render(PasswordGenerator)).toMatch(/<output[^>]*><\/output>/);
  });
  it("shows the default EMI result with Indian grouping", () => {
    // 10,00,000 at 8.5% for 240 months = 8,678 a month.
    expect(render(Emi)).toContain("8,678");
  });
});

describe("unit converters render on the server", () => {
  it.each(TEMPLATE_TOOL_IDS.unit.map((id) => [id]))("%s", (id) => {
    const html = renderToStaticMarkup(createElement(UnitConverter, { params: {}, toolId: id }));
    expect(html.length).toBeGreaterThan(100);
    expect(html).not.toMatch(/>undefined<|>NaN</);
  });
});

describe("text tools render on the server", () => {
  it.each(TEMPLATE_TOOL_IDS.text.map((id) => [id]))("%s", (id) => {
    const html = renderToStaticMarkup(createElement(TextTool, { params: {}, toolId: id }));
    expect(html.length).toBeGreaterThan(100);
    expect(html).not.toMatch(/>undefined<|>NaN</);
  });
});
