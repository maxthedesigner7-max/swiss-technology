import { describe, expect, it } from "vitest";
import { phoneKey, whatsappNumber } from "@/lib/customers";
import { waNumber } from "@/lib/order-messages";
import { newOrderReference, referenceCandidates } from "@/lib/order-reference";
import { receiptKey, receiptKeyMatches, receiptPath } from "@/lib/receipt";

describe("phone matching", () => {
  it("treats every way of writing a UAE mobile as the same customer", () => {
    const forms = ["+971 52 299 2877", "00971 52 299 2877", "0522992877", "971522992877", "052-299-2877"];
    for (const form of forms) expect(phoneKey(form)).toBe("522992877");
  });

  it("keeps foreign numbers comparable whichever prefix is typed", () => {
    expect(phoneKey("+966 50 123 4567")).toBe(phoneKey("00966 50 123 4567"));
  });

  it("builds WhatsApp numbers with the country code", () => {
    for (const form of ["+971 52 299 2877", "00971 52 299 2877", "052 299 2877"]) {
      expect(whatsappNumber(form)).toBe("971522992877");
      expect(waNumber(form)).toBe("971522992877");
    }
  });
});

describe("order references", () => {
  it("are SWT- plus six characters that can't be misheard (no 0/O or 1/I)", () => {
    for (let i = 0; i < 200; i += 1) {
      expect(newOrderReference()).toMatch(/^SWT-[A-HJ-NP-Z2-9]{6}$/);
    }
  });

  it("understands the ways customers type a reference", () => {
    expect(referenceCandidates("swt-7k3qxp")).toContain("SWT-7K3QXP");
    expect(referenceCandidates("SWT 7K3QXP")).toContain("SWT-7K3QXP");
    expect(referenceCandidates("7k3qxp")).toContain("SWT-7K3QXP");
    expect(referenceCandidates("!!")).toEqual([]);
  });
});

describe("private receipt links", () => {
  it("open only with the key made for that order", () => {
    const key = receiptKey("SWT-7K3QXP");
    expect(receiptKeyMatches("SWT-7K3QXP", key)).toBe(true);
    expect(receiptKeyMatches("SWT-7K3QXQ", key)).toBe(false);
    expect(receiptKeyMatches("SWT-7K3QXP", key.slice(0, -1) + (key.endsWith("A") ? "B" : "A"))).toBe(false);
    expect(receiptKeyMatches("SWT-7K3QXP", undefined)).toBe(false);
  });

  it("carry the key in the link, under /ar for Arabic", () => {
    expect(receiptPath("SWT-7K3QXP")).toBe(`/order/SWT-7K3QXP?key=${receiptKey("SWT-7K3QXP")}`);
    expect(receiptPath("SWT-7K3QXP", "ar").startsWith("/ar/order/SWT-7K3QXP?key=")).toBe(true);
  });
});
