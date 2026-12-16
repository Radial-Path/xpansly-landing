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

export const ROLES = [
  "Founder / CEO",
  "Head of Marketing / CMO",
  "Marketing team member",
  "Revenue / Sales leader",
  "Agency or growth partner",
  "Other",
];

export type EarlyAccessPayload =
  | { source: "hero"; email: string }
  | { source: "cta"; mode: "email"; email: string }
  | { source: "cta"; mode: "full"; email: string; name: string; company: string; role: string };

// Keep the notice sent with each submission identical to the one shown on the page.
export const consentText = {
  email: "By joining, you agree that Radial Path can store your email in HubSpot and email you about Xpansly early access. You can unsubscribe at any time.",
  full: "By requesting access, you agree that Radial Path can store your name, work email, company and role in HubSpot to manage your request and email you about Xpansly early access. You can unsubscribe at any time.",
};

// Public form identifiers only. Never ship a private app token to the browser.
const endpoint =
  "https://api-eu1.hsforms.com/submissions/v3/integration/submit/143161151/3119eb39-adaa-45ca-bfbf-71140f1be636";

export async function submitEarlyAccess(payload: EarlyAccessPayload): Promise<void> {
  const { email, source } = payload;
  const error = validateWorkEmail(email);
  if (error) throw new Error(error);

  const fields = [{ name: "email", value: email.trim() }];
  if (payload.source === "cta" && payload.mode === "full") {
    if (!payload.name?.trim()) throw new Error("Enter your name.");
    if (!payload.company?.trim()) throw new Error("Enter your company.");
    if (!ROLES.includes(payload.role)) throw new Error("Choose your role.");

    // HubSpot stores names in two properties. Omit an absent surname to avoid clearing one.
    const [first, ...rest] = payload.name.trim().split(/\s+/);
    fields.push({ name: "firstname", value: first });
    if (rest.length) fields.push({ name: "lastname", value: rest.join(" ") });
    fields.push(
      { name: "company", value: payload.company.trim() },
      { name: "xpansly_role", value: payload.role },
    );
  }
  const notice = consentText[payload.source === "hero" ? "email" : payload.mode];
  if (!notice) throw new Error("Choose a valid sign-up form.");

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
        fields,
        context: {
          pageUri: "https://xpansly.ai/",
          pageName: source === "hero" ? "Xpansly early access – hero" : "Xpansly early access – footer",
        },
        legalConsentOptions: {
          consent: { consentToProcess: true, text: notice, communications: [] },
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
