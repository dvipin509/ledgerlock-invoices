import styles from "../styles/privacy.module.css";
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_SECTIONS,
  PRIVACY_UPDATED,
} from "../content/privacy";

export function meta() {
  return [
    { title: "Privacy Policy for LedgerLock Invoices" },
    {
      name: "description",
      content:
        "How LedgerLock Invoices processes Shopify order and customer information to generate tax invoices and credit notes.",
    },
  ];
}

export default function Privacy() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <p className={styles.kicker}>LedgerLock Invoices</p>
        <h1 className={styles.title}>Privacy Policy</h1>
        <p className={styles.updated}>Last updated {PRIVACY_UPDATED}</p>
        {PRIVACY_SECTIONS.map((section) => (
          <section className={styles.section} key={section.heading}>
            <h2 className={styles.heading}>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p
                className={
                  section.heading === "Contact"
                    ? `${styles.paragraph} ${styles.contact}`
                    : styles.paragraph
                }
                key={paragraph}
              >
                {section.heading === "Contact" ? (
                  <>
                    For support or privacy questions, email{" "}
                    <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
                      {PRIVACY_CONTACT_EMAIL}
                    </a>
                    .
                  </>
                ) : (
                  paragraph
                )}
              </p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
