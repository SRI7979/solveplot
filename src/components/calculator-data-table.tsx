import type { DataTable } from "@/lib/desmos-data-table";
import MathExpression from "./math-expression";
import styles from "./calculator-data-table.module.css";

/** The same paired coordinates in the solution and saved-trick preview. */
export default function CalculatorDataTable({ table, label }: { table: DataTable; label: string }) {
  return <table className={styles.table} aria-label={label}>
    <thead><tr>{table.columns.map(column => <th key={column.latex} scope="col"><MathExpression latex={column.latex} /></th>)}</tr></thead>
    <tbody>{table.columns[0].values.map((_, index) => <tr key={index}>{table.columns.map(column => <td key={column.latex}><MathExpression latex={column.values[index]} /></td>)}</tr>)}</tbody>
  </table>;
}
