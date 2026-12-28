import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SolvePlotMark } from "@/components/solveplot-logo";
import s from "./checkout.module.css";

export function CheckoutNav() {
  return (
    <nav className={s.nav} aria-label="Checkout">
      <Link prefetch={false} href="/?landing=1" className={s.brand}>
        <span>
          <SolvePlotMark />
        </span>
        SolvePlot
      </Link>
      <Link prefetch={false} href="/plans" className={s.back}>
        <ArrowLeft size={16} />
        Back to plans
      </Link>
    </nav>
  );
}

export function PaymentSkeleton() {
  return (
    <div role="status" aria-label="Loading payment options" className={s.skeleton}>
      <div aria-hidden="true">
        <i className={s.label} />
        <i className={s.amount} />
        <div className={s.placeholderForm}>
          <div className={s.wallets}>
            <i />
            <i />
          </div>
          <i className={s.label} />
          <i className={s.field} />
          <i className={s.label} />
          <div className={s.methods}>
            {[0, 1, 2, 3].map((id) => (
              <i key={id} />
            ))}
          </div>
          <i className={s.confirm} />
        </div>
      </div>
    </div>
  );
}
