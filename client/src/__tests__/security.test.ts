import { beforeEach, describe, expect, it } from "vitest";
import { resetEnquiryCooldownForTests, submitEnquiry } from "../services/enquiryService";
import { isSafeUrl, sanitizeTextInput, validateEnquiryPayload } from "../shared/utils/security";

describe("security & enquiry validation", () => {
  beforeEach(() => {
    resetEnquiryCooldownForTests();
  });

  it("allows safe URLs and blocks dangerous schemes", () => {
    expect(isSafeUrl("https://maps.google.com/?q=Sambalpur")).toBe(true);
    expect(isSafeUrl("/wushu.png")).toBe(true);
    expect(isSafeUrl("#/events")).toBe(true);
    expect(isSafeUrl("mailto:sambalpurwushu@gmail.com")).toBe(true);
    expect(isSafeUrl("tel:+919876543210")).toBe(true);

    const unsafeJsUrl = ["java", "script:alert(1)"].join("");
    expect(isSafeUrl(unsafeJsUrl)).toBe(false);
    expect(isSafeUrl("DATA:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeUrl("")).toBe(false);
  });

  it("strips control characters from user input", () => {
    expect(sanitizeTextInput("  Subham\u0000 Mohanty \u0007 ")).toBe("Subham Mohanty");
  });

  it("rejects invalid contact info or short messages", () => {
    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        contactInfo: "not-a-contact",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
      }),
    ).toContain("valid phone number or email");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        contactInfo: "subham@example.com",
        topic: "General Enquiry",
        message: "Hi",
      }),
    ).toContain("between 10 and");
  });

  it("accepts valid enquiry and enforces rate-limit cooldown", () => {
    const valid = {
      senderName: "Subham Mohanty",
      contactInfo: "+91 98765 43210",
      topic: "General Enquiry",
      message: "Please share upcoming Sambalpur Sanda camp dates.",
    };

    const first = submitEnquiry(valid, 100_000);
    expect(first.ok).toBe(true);

    const secondTooSoon = submitEnquiry(valid, 102_000);
    expect(secondTooSoon.ok).toBe(false);
    expect(secondTooSoon.message).toContain("wait");

    const afterCooldown = submitEnquiry(valid, 110_000);
    expect(afterCooldown.ok).toBe(true);
  });
});
