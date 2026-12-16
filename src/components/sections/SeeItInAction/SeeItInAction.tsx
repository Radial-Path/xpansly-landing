import { Section } from "@/components/ui";
import { sectionIds } from "@/config/site";
import { Walkthrough } from "./Walkthrough";
import styles from "./SeeItInAction.module.css";

/** See it in action (Figma 967:4879): heading, then the product walkthrough. */
export function SeeItInAction() {
  return (
    <Section id={sectionIds.seeItInAction} labelledBy="seeItInAction-title" className={styles.section}>
      <div className={styles.header}>
        <h2 id="seeItInAction-title" className={`t-h1 ${styles.headline}`}>
          See it in action.
        </h2>
        <p className={`t-body-lg ${styles.sub}`}>From the first signal to an approved Path, in one place.</p>
      </div>
      <Walkthrough />
    </Section>
  );
}
