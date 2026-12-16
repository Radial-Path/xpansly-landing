import { site } from "@/config/site";
import { consentText } from "@/lib/forms";
import styles from "./SignupNotice.module.css";

export function SignupNotice({ id }: { id: string }) {
  return (
    <p id={id} className={`t-caption ${styles.notice}`}>
      {consentText}{" "}
      <a href={site.privacyUrl} target="_blank" rel="noopener noreferrer">Privacy policy</a>
      <noscript> Enable JavaScript to join the list.</noscript>
    </p>
  );
}
