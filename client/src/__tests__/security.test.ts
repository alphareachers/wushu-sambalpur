import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetEnquiryCooldownForTests, submitEnquiry } from "../services/enquiryService";
import {
  resetTestimonialCooldownForTests,
  submitTestimonial,
} from "../services/testimonialsService";
import {
  isSafeUrl,
  isValidEmail,
  isValidPhoneNumber,
  sanitizeIndianPhoneDigits,
  sanitizeTextInput,
  validateEnquiryPayload,
  validateTestimonialPayload,
} from "../shared/utils/security";

describe("security & enquiry validation", () => {
  beforeEach(() => {
    resetEnquiryCooldownForTests();
    resetTestimonialCooldownForTests();
  });

  it("allows safe URLs and blocks dangerous schemes", () => {
    expect(isSafeUrl("https://maps.google.com/?q=Sambalpur")).toBe(true);
    expect(isSafeUrl("/images/hero/sanda.webp")).toBe(true);
    expect(isSafeUrl("#/events")).toBe(true);
    expect(isSafeUrl("mailto:sambalpurwushu@gmail.com")).toBe(true);
    expect(isSafeUrl("tel:+919000143210")).toBe(true);

    const unsafeJsUrl = ["java", "script:alert(1)"].join("");
    expect(isSafeUrl(unsafeJsUrl)).toBe(false);
    expect(isSafeUrl("DATA:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeUrl("//evil.com/x.png")).toBe(false);
    expect(isSafeUrl("//evil/x.png")).toBe(false);
    expect(isSafeUrl("")).toBe(false);
  });

  it("strips control characters from user input and caps Indian phone digits to 10", () => {
    expect(sanitizeTextInput("  Subham\u0000 Mohanty \u0007 ")).toBe("Subham Mohanty");
    expect(sanitizeIndianPhoneDigits("+91 90001-43210999")).toBe("9000143210");
    expect(sanitizeIndianPhoneDigits("abc9000143210xyz")).toBe("9000143210");
  });

  it("enforces 10-digit Indian phone numbers and strict email format", () => {
    expect(isValidPhoneNumber("+91 90001 43210")).toBe(true);
    expect(isValidPhoneNumber("9000143210")).toBe(true);
    expect(isValidPhoneNumber("90001")).toBe(false);
    expect(isValidPhoneNumber("----------")).toBe(false);
    expect(isValidPhoneNumber("0000000000")).toBe(false);
    expect(isValidPhoneNumber("12345678901")).toBe(false);

    expect(isValidEmail("subham@example.com")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(isValidEmail("a..b@example.com")).toBe(false);
    expect(isValidEmail("user@domain")).toBe(false);
  });

  it("rejects invalid names, phones, emails, short messages, or missing consent", () => {
    expect(
      validateEnquiryPayload({
        senderName: "12345",
        phone: "+91 90001 43210",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
        consentAccepted: true,
      }),
    ).toContain("include letters");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        phone: "not-a-phone",
        email: "subham@example.com",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
        consentAccepted: true,
      }),
    ).toContain("10-digit phone number");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        phone: "+91 90001 43210",
        email: "bad-email",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
        consentAccepted: true,
      }),
    ).toContain("valid email address");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        phone: "+91 90001 43210",
        topic: "General Enquiry",
        message: "Hi",
        consentAccepted: true,
      }),
    ).toContain("between 10 and");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        phone: "+91 90001 43210",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
        consentAccepted: false,
      }),
    ).toContain("Privacy Policy consent");

    expect(
      validateEnquiryPayload({
        senderName: "Subham",
        phone: "+91 90001 43210",
        topic: "General Enquiry",
        message: "Looking to join the winter conditioning camp.",
      }),
    ).toContain("Privacy Policy consent");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("delivers validated enquiries to backend and enforces cooldown", async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            ok: true,
            id: "enq-1",
            message: "Thank you! Your enquiry has been sent to the district administration.",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const missingConsent = await submitEnquiry(
      {
        senderName: "Subham Mohanty",
        phone: "+91 90001 43210",
        email: "subham@example.com",
        topic: "General Enquiry",
        message: "Please share upcoming Sambalpur Sanda camp dates.",
        consentAccepted: false,
      },
      99_000,
    );
    expect(missingConsent.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const valid = {
      senderName: "Subham Mohanty",
      phone: "+91 90001 43210",
      email: "subham@example.com",
      topic: "General Enquiry",
      message: "Please share upcoming Sambalpur Sanda camp dates.",
      consentAccepted: true,
    };

    const first = await submitEnquiry(valid, 100_000);
    expect(first.ok).toBe(true);
    expect(first.message).toContain("sent to the district administration");

    const secondTooSoon = await submitEnquiry(valid, 102_000);
    expect(secondTooSoon.ok).toBe(false);
    expect(secondTooSoon.message).toContain("wait");

    const afterCooldown = await submitEnquiry(valid, 110_000);
    expect(afterCooldown.ok).toBe(true);
    expect(afterCooldown.message).toContain("sent to the district administration");
  });

  it("validates visitor testimonial submissions and enforces DPDP consent", async () => {
    expect(
      validateTestimonialPayload({
        author: "Ananya",
        role: "Taolu Athlete",
        tag: "Athlete",
        quote: "Too short.",
        consentAccepted: true,
      }),
    ).toContain("between 15 and 800");

    expect(
      validateTestimonialPayload({
        author: "Ananya",
        role: "Taolu Athlete",
        tag: "Athlete",
        quote: "Dedicated coaching and regular conditioning camps every month.",
        consentAccepted: false,
      }),
    ).toContain("Privacy Policy consent");

    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            ok: true,
            id: "test-1",
            message:
              "Thank you! Your testimonial has been sent for admin approval and will appear publicly once approved.",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const submitted = await submitTestimonial(
      {
        author: "Ananya Nayak",
        role: "Senior Athlete, Burla Dojo",
        tag: "Athlete",
        quote: "Dedicated coaching and regular conditioning camps every month.",
        consentAccepted: true,
      },
      200_000,
    );
    expect(submitted.ok).toBe(true);
    expect(submitted.message).toContain("admin approval");
  });
});
