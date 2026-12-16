import assert from "node:assert/strict";
import { test } from "node:test";
import { consentText, ROLES, submitEarlyAccess } from "../src/lib/forms.ts";

const footer = {
  source: "cta", mode: "full", email: "  qa+join@example.org ",
  name: "   Amina   de Silva ", company: "  Example Ltd ", role: "Other",
};

function recordSubmissions(t) {
  const calls = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ inlineMessage: "Thank you" }),
  );
  return () => {
    const [url, options] = calls.mock.calls.at(-1).arguments;
    assert.equal(url, "https://api-eu1.hsforms.com/submissions/v3/integration/submit/143161151/3119eb39-adaa-45ca-bfbf-71140f1be636");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    const payload = JSON.parse(options.body);
    assert.equal(payload.context.pageUri, "https://xpansly.ai/");
    return payload;
  };
}

test("the hero and email-only fallback never send blank or extra contact properties", async (t) => {
  const read = recordSubmissions(t);
  for (const source of ["hero", "cta"]) {
    await submitEarlyAccess({ ...footer, source, mode: "email" });
    const payload = read();
    assert.deepEqual(payload.fields, [{ name: "email", value: "qa+join@example.org" }]);
    assert.ok(payload.context.pageName.endsWith(source === "hero" ? "hero" : "footer"));
    assert.deepEqual(payload.legalConsentOptions.consent, {
      consentToProcess: true, text: consentText.email, communications: [],
    });
  }
});

test("all six footer choices use the dedicated RP role property with the full notice", async (t) => {
  const read = recordSubmissions(t);
  assert.deepEqual(ROLES, [
    "Founder / CEO", "Head of Marketing / CMO", "Marketing team member",
    "Revenue / Sales leader", "Agency or growth partner", "Other",
  ]);
  for (const role of ROLES) {
    await submitEarlyAccess({ ...footer, role });
    const payload = read();
    assert.deepEqual(payload.fields, [
      { name: "email", value: "qa+join@example.org" },
      { name: "firstname", value: "Amina" },
      { name: "lastname", value: "de Silva" },
      { name: "company", value: "Example Ltd" },
      { name: "xpansly_role", value: role },
    ]);
    assert.equal(payload.context.pageName, "Xpansly early access – footer");
    assert.match(consentText.full, /name, work email, company and role/);
    assert.deepEqual(payload.legalConsentOptions.consent, {
      consentToProcess: true, text: consentText.full, communications: [],
    });
  }
});

test("a single name never sends a blank surname", async (t) => {
  const read = recordSubmissions(t);
  await submitEarlyAccess({ ...footer, name: "  José  " });
  const { fields } = read();
  assert.equal(fields.find(f => f.name === "firstname").value, "José");
  assert.ok(!fields.some(f => f.name === "lastname"));
});

test("incomplete data, unlisted roles and invalid emails never leave the page", async (t) => {
  const calls = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected"); });
  for (const invalid of [
    { name: " " }, { name: undefined }, { company: " " }, { role: "" },
    { role: "unknown" }, { email: "example@gmail.com" }, { mode: undefined },
  ]) {
    await assert.rejects(submitEarlyAccess({ ...footer, ...invalid }));
  }
  for (const email of [" ", "broken", "name@gmail.com", "a".repeat(254) + "@example.org"]) {
    await assert.rejects(submitEarlyAccess({ email, source: "hero" }));
  }
  assert.equal(calls.mock.callCount(), 0);
});

test("network errors and unconfirmed responses do not show success or expose details", async (t) => {
  const replies = [
    new Error("private detail"), new Response("private detail", {status: 400}),
    new Response("", {status: 429}), new Response("", {status: 503}),
    new Response("not JSON"), Response.json({}), Response.json({errors: ["private detail"]}),
  ];
  const calls = t.mock.method(globalThis, "fetch", async () => {
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply;
  });
  for (let i = 0; i < 7; i++) {
    await assert.rejects(submitEarlyAccess(footer),
      {message: "We couldn’t confirm your sign-up. Please try again."});
  }
  assert.equal(calls.mock.callCount(), 7);
});
