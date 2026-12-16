import assert from "node:assert/strict";
import { test } from "node:test";
import { consentText, submitEarlyAccess } from "../src/lib/forms.ts";

test("sends only the work email and the sign-up context to RP", async (t) => {
  const calls = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ inlineMessage: "Thank you" }),
  );
  for (const source of ["hero", "cta"]) {
    await submitEarlyAccess({ email: "  qa+join@example.org ", source });
    const [url, options] = calls.mock.calls.at(-1).arguments;
    assert.equal(url, "https://api-eu1.hsforms.com/submissions/v3/integration/submit/143161151/3119eb39-adaa-45ca-bfbf-71140f1be636");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    const payload = JSON.parse(options.body);
    assert.deepEqual(payload.fields, [{name: "email", value: "qa+join@example.org"}]);
    assert.equal(payload.context.pageUri, "https://xpansly.ai/");
    assert.ok(payload.context.pageName.endsWith(source === "hero" ? "hero" : "footer"));
    assert.deepEqual(payload.legalConsentOptions.consent, {
      consentToProcess: true, text: consentText, communications: [],
    });
  }
  assert.equal(calls.mock.callCount(), 2);
});

test("invalid and personal addresses never leave the page", async (t) => {
  const calls = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected"); });
  for (const email of [" ", "broken", "name@gmail.com", "a".repeat(254) + "@example.org"]) {
    await assert.rejects(submitEarlyAccess({email, source: "hero"}));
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
    await assert.rejects(submitEarlyAccess({email: "qa@example.org", source: "cta"}),
      {message: "We couldn’t confirm your sign-up. Please try again."});
  }
  assert.equal(calls.mock.callCount(), 7);
});
