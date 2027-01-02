import { describe, expect, it } from "vitest";
import {
  analyseIsbn, cardNetwork, decodeVin, gs1Prefix, gstinCheckChar, gtinCheck, luhnCheckDigit, luhnValid, validateGstin, validateIban, verhoeffDigit, verhoeffValid,
} from "@/engines/calc/identifiers";

describe("identifier check digits (published examples)", () => {
  it("IBAN", () => {
    expect(validateIban("GB82 WEST 1234 5698 7654 32")).toMatchObject({ valid: true, country: "United Kingdom", expectedCheck: "82" });
    expect(validateIban("DE89370400440532013000").valid).toBe(true);
    expect(validateIban("GB82 WEST 1234 5698 7654 33").valid).toBe(false);
    expect(validateIban("DE8937040044053201300").problems[0]).toMatch(/22 characters/);
  });
  it("ISBN", () => {
    expect(analyseIsbn("0-306-40615-2")).toMatchObject({ kind: "ISBN-10", valid: true, isbn13: "9780306406157" });
    expect(analyseIsbn("978-0-306-40615-7")).toMatchObject({ kind: "ISBN-13", valid: true, isbn10: "0306406152" });
    expect(analyseIsbn("030640615")?.expected).toBe("2");
    expect(analyseIsbn("0-306-40615-3")?.valid).toBe(false);
  });
  it("VIN", () => {
    const v = decodeVin("1M8GDM9AXKP042788");
    expect(v).toMatchObject({ checkOk: true, expected: "X", region: "North America: USA" });
    expect(decodeVin("11111111111111111")).toMatchObject({ checkOk: true });
    expect(decodeVin("WVWZZZ1KZ6W000001")).toMatchObject({ maker: "Volkswagen (Germany)" });
    expect("error" in decodeVin("1M8GDM9AXKP04278O")).toBe(true);
    expect(decodeVin("5YJ3E1EA7JF000001")).toMatchObject({ likely: 2018 });
  });
  it("Luhn and cards", () => {
    expect(luhnValid("79927398713")).toBe(true);
    expect(luhnValid("79927398710")).toBe(false);
    expect(luhnCheckDigit("7992739871")).toBe("3");
    expect(cardNetwork("4111111111111111")).toBe("Visa");
    expect(cardNetwork("5555555555554444")).toBe("Mastercard");
    expect(cardNetwork("378282246310005")).toBe("American Express");
  });
  it("GS1 barcodes", () => {
    expect(gtinCheck("400638133393")).toBe("1");
    expect(gtinCheck("03600029145")).toBe("2");
    expect(gtinCheck("9638507")).toBe("4");
    expect(gs1Prefix("8901234567890")).toBe("India");
    expect(gs1Prefix("9780306406157")).toBe("Books (ISBN)");
  });
  it("GSTIN and Aadhaar (Verhoeff)", () => {
    const body = "27AAPFU0939F1Z";
    expect(gstinCheckChar(body)).toBe("V");
    const g = validateGstin("27AAPFU0939F1ZV");
    expect(g).toMatchObject({ valid: true, state: "Maharashtra", pan: "AAPFU0939F", holder: "Firm / LLP" });
    expect(validateGstin("27AAPFU0939F1ZW").valid).toBe(false);
    expect(verhoeffDigit("236")).toBe("3");
    expect(verhoeffValid("2363")).toBe(true);
    expect(verhoeffValid("2364")).toBe(false);
  });
});
