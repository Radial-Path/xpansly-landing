"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SignupNotice } from "../SignupNotice";
import { Button, SelectField, TextField } from "@/components/ui";
import { ctaFormMode } from "@/config/site";
import { ROLES, submitEarlyAccess, validateRequired, validateWorkEmail } from "@/lib/forms";
import styles from "./EarlyAccessForm.module.css";

type FieldName = "name" | "email" | "company" | "role";
type Errors = Partial<Record<FieldName, string>>;
type Status = "idle" | "submitting" | "success" | "error";

const IDS: Record<FieldName, string> = {
  name: "cta-name",
  email: "cta-email",
  company: "cta-company",
  role: "cta-role",
};

/** Small client leaf: validates on submit, focuses the first invalid field, announces the result. */
export function EarlyAccessForm() {
  const [ready, setReady] = useState(false);
  const sending = useRef(false);
  useEffect(() => setReady(true), []);
  const full = ctaFormMode === "full";
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const disabled = !ready || status === "submitting";
  const [serverError, setServerError] = useState("");
  const [focusTick, setFocusTick] = useState(0);
  const messageRef = useRef<HTMLDivElement>(null);
  const order: FieldName[] = full ? ["name", "email", "company", "role"] : ["email"];

  // Move focus to the first invalid field once the error state has rendered.
  useEffect(() => {
    if (!focusTick) return;
    const first = order.find((f) => errors[f]);
    if (first) document.getElementById(IDS[first])?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTick]);

  // On success the form is hidden, so move focus to the confirmation.
  useEffect(() => {
    if (status === "success") messageRef.current?.focus();
  }, [status]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || sending.current || status === "success") return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "");

    const next: Errors = {};
    if (full) {
      next.name = validateRequired(get("name"), "name") ?? undefined;
      next.company = validateRequired(get("company"), "company") ?? undefined;
      next.role = ROLES.includes(get("role")) ? undefined : "Choose your role.";
    }
    next.email = validateWorkEmail(get("email")) ?? undefined;
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v)) as Errors;
    setErrors(clean);
    if (Object.keys(clean).length) {
      setStatus("idle");
      setFocusTick((t) => t + 1);
      return;
    }

    sending.current = true;
    setStatus("submitting");
    setServerError("");
    try {
      const email = get("email").trim();
      await submitEarlyAccess(
        full
          ? { source: "cta", mode: "full", email, name: get("name"), company: get("company"), role: get("role") }
          : { source: "cta", mode: "email", email },
      );
      setStatus("success");
    } catch (err) {
      setServerError(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    } finally {
      sending.current = false;
    }
  }

  return (
    <>
      <form method="post" aria-describedby="cta-consent" onSubmit={onSubmit} noValidate hidden={status === "success"} className={styles.form}>
        <div className={`${styles.fields} ${full ? "" : styles.single}`}>
          {full ? (
            <TextField
              id={IDS.name}
              name="name"
              label="Name"
              type="text"
              autoComplete="name"
              disabled={disabled}
              required
              error={errors.name}
            />
          ) : null}
          <TextField
            id={IDS.email}
            name="email"
            label="Work email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            disabled={disabled}
            required
            error={errors.email}
          />
          {full ? (
            <>
              <TextField
                id={IDS.company}
                name="company"
                label="Company"
                type="text"
                autoComplete="organization"
                disabled={disabled}
                required
                error={errors.company}
              />
              <SelectField
                id={IDS.role}
                name="role"
                label="Your role"
                placeholder="Choose your role"
                defaultValue=""
                disabled={disabled}
                required
                error={errors.role}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectField>
            </>
          ) : null}
        </div>

        <div className={styles.actions}>
          <Button type="submit" disabled={!ready} block loading={status === "submitting"}>
            Request early access
          </Button>
          <SignupNotice id="cta-consent" mode={ctaFormMode} />
        </div>
      </form>

      {/* Always mounted so assistive tech announces changes. */}
      <div aria-live="polite" className={styles.status}>
        {status === "success" ? (
          <div ref={messageRef} tabIndex={-1} className={styles.success}>
            <p className={`t-h2 ${styles.successTitle}`}>You’re on the list.</p>
            <p className={`t-body ${styles.successBody}`}>
              Thanks for your interest. We’ll be in touch personally when your place is ready.
            </p>
          </div>
        ) : null}
        {status === "error" ? (
          <p role="alert" className={`t-body-sm ${styles.serverError}`}>
            {serverError}
          </p>
        ) : null}
      </div>
    </>
  );
}
