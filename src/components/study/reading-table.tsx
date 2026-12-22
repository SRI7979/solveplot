import type { ReadingTable } from "@/content/english";
import styles from "./study.module.css";

export default function PassageTable({ table }: { table: ReadingTable }) {
  return (
    <table className={styles.readingTable}>
      <caption>{table.caption}</caption>
      <thead>
        <tr>
          {table.headers.map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map(([label, ...values]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            {values.map((value, index) => (
              <td key={table.headers[index + 1]}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
