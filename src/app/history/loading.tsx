import "@/components/cloud/cloud.css";
import styles from "./history.module.css";

export default function Loading() {
  return (
    <div className={`cloud-page ${styles.page}`} role="status">
      <div className={styles.banner}>
        <div className={styles.intro}>
          <h1>History</h1>
        </div>
      </div>
      <div className={styles.content}>Loading your questions…</div>
    </div>
  );
}
