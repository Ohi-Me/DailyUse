import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tools } from "@/registry";
import { CALC_CONFIGS } from "@/tool-ui/configs/calculators";
import { TEXT_CONFIGS } from "@/tool-ui/configs/text";
import { IMAGE_CONFIGS } from "@/tool-ui/templates/image-tool";
import { buildUpi, buildVcard, buildWifi, QR_CONFIGS } from "@/tool-ui/templates/qr-form";
import { FILE_CONFIGS } from "@/tool-ui/configs/files";
import { UNIT_TOOLS } from "@/tool-ui/configs/units";
import { initialValues } from "@/tool-ui/parts/fields";
import { TEMPLATE_TOOL_IDS } from "@/tool-ui/template-ids";

const source = readFileSync("src/tool-ui/loaders.tsx", "utf8");
const bespoke = new Map(
  [...source.matchAll(/"([a-z0-9-]+\.[a-z0-9-]+)": dynamic\(\(\) => import\("\.\/(tools\/[a-z0-9-]+)"\)/g)].map((m) => [m[1], m[2]]),
);
const templated = Object.values(TEMPLATE_TOOL_IDS).flat() as string[];

const CONFIG_MAPS: Record<keyof typeof TEMPLATE_TOOL_IDS, Record<string, unknown>> = {
  unit: UNIT_TOOLS,
  calc: CALC_CONFIGS,
  text: TEXT_CONFIGS,
  image: IMAGE_CONFIGS,
  qr: QR_CONFIGS,
  file: FILE_CONFIGS,
};

describe("tool UI loaders", () => {
  it("bespoke UI files exist", () => {
    for (const [id, path] of bespoke) expect(existsSync(`src/tool-ui/${path}.tsx`), `${id}: ${path} is missing`).toBe(true);
  });

  it("every listed tool has exactly one UI, and no UI is orphaned", () => {
    const all = [...bespoke.keys(), ...templated];
    expect(new Set(all).size, "a tool is mapped twice").toBe(all.length);
    expect(all.sort()).toEqual(tools.map((t) => t.id).sort());
  });

  it("every templated tool has a config, and every config is used", () => {
    for (const [kind, ids] of Object.entries(TEMPLATE_TOOL_IDS)) {
      const map = CONFIG_MAPS[kind as keyof typeof TEMPLATE_TOOL_IDS];
      expect(Object.keys(map).sort(), `${kind} configs`).toEqual([...ids].sort());
    }
  });
});

describe("calculator configs", () => {
  it("compute with their default values without throwing", () => {
    for (const [id, config] of Object.entries(CALC_CONFIGS)) {
      const v = initialValues(config.fields);
      expect(() => config.compute(v), id).not.toThrow();
      const r = config.compute(v);
      if (r) expect(r.error, `${id} errors on its defaults`).toBeUndefined();
    }
  }, 20_000);

  it("applies URL presets to fields", () => {
    const v = initialValues(CALC_CONFIGS["finance.gst"].fields, { rate: "5" });
    expect(v.rate).toBe("5");
  });

  it("GST adds and removes correctly with the CGST/SGST split", () => {
    const gst = CALC_CONFIGS["finance.gst"];
    const add = gst.compute({ ...initialValues(gst.fields), amount: "1000", rate: "18" })!;
    expect(add.stats!.find((s) => s.label === "Total with GST")!.value).toBeCloseTo(1180);
    expect(add.stats!.find((s) => s.label.startsWith("CGST"))!.value).toBeCloseTo(90);
    const remove = gst.compute({ ...initialValues(gst.fields), amount: "1180", rate: "18", mode: "remove" })!;
    expect(remove.stats!.find((s) => s.label === "Price before GST")!.value).toBeCloseTo(1000);
  });

  it("attendance says how many classes are needed", () => {
    const c = CALC_CONFIGS["education.attendance"];
    const r = c.compute({ attended: "42", total: "60", required: "75" })!;
    expect(r.stats![1].value).toBe("12 classes");
  });
});

describe("QR payloads", () => {
  it("escapes Wi-Fi fields", () => {
    expect(buildWifi({ ssid: "Home;Net", password: String.raw`p:a\ss`, security: "WPA", hidden: "false" })).toBe(String.raw`WIFI:T:WPA;S:Home\;Net;P:p\:a\\ss;H:false;;`);
  });
  it("builds UPI links and rejects bad IDs", () => {
    expect(buildUpi({ vpa: "asha@okaxis", name: "Asha K", amount: "250", note: "" })).toEqual({ text: "upi://pay?pa=asha%40okaxis&pn=Asha%20K&am=250.00&cu=INR" });
    expect(buildUpi({ vpa: "not-an-id" })).toHaveProperty("error");
  });
  it("builds a vCard", () => {
    expect(buildVcard({ first: "Asha", last: "Rao", phone: "+91 98765 43210" })).toContain("TEL;TYPE=CELL:+91 98765 43210");
  });
});
