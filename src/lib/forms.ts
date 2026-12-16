/** Work email validation and the public RP early-access form. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Common personal mail domains; early access asks for a work email. */
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "hotmail.co.uk",
  "outlook.com",
  "live.com",
  "yahoo.com",
  "yahoo.co.uk",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
]);

export function validateWorkEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "Enter your work email.";
  if (v.length > 254 || !EMAIL_RE.test(v)) return "Enter a valid email address, like name@company.com.";
  const domain = v.split("@")[1]?.toLowerCase() ?? "";
  if (PERSONAL_DOMAINS.has(domain)) return "Please use your work email address.";
  return null;
}

export function validateRequired(value: string, label: string): string | null {
  return value.trim() ? null : `Enter your ${label.toLowerCase()}.`;
}

export type EarlyAccessPayload = {
  email: string;
  name?: string;
  company?: string;
  role?: string;
  source: "hero" | "cta";
};

// Keep the text sent with a submission identical to what the visitor saw.
export const consentText =
  "By joining, you agree that Radial Path can store your email in HubSpot and email you about Xpansly early access. You can unsubscribe at any time.";

// Public form identifiers only. Never ship a private app token to the browser.
const endpoint =
  "https://api-eu1.hsforms.com/submissions/v3/integration/submit/143161151/3119eb39-adaa-45ca-bfbf-71140f1be636";

export async function submitEarlyAccess({ email, source }: EarlyAccessPayload): Promise<void> {
  const error = validateWorkEmail(email);
  if (error) throw new Error(error);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: [{ name: "email", value: email.trim() }],
        context: {
          pageUri: "https://xpansly.ai/",
          pageName: source === "hero" ? "Xpansly early access – hero" : "Xpansly early access – footer",
        },
        legalConsentOptions: {
          consent: { consentToProcess: true, text: consentText, communications: [] },
        },
      }),
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!data?.inlineMessage && !data?.redirectUri) throw new Error();
  } catch {
    // Never reflect a vendor error, request details or the address back into the page.
    throw new Error("We couldn’t confirm your sign-up. Please try again.");
  } finally {
    clearTimeout(timer);
  }
}
