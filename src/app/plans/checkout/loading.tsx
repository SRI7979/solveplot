import { CheckoutNav, PaymentSkeleton } from "./checkout-shell";
import { Flight } from "../flight";
import s from "./checkout.module.css";

export default function Loading() {
  return (
    <main className={s.page}>
      <CheckoutNav />
      <div className={s.layout}>
        <div aria-hidden="true" className={s.benefits}>
          <div className={s.art}>
            <Flight />
          </div>
          <div className={s.heroSkeleton}>
            <i />
            <i />
          </div>
        </div>
        <section className={s.card}>
          <div aria-hidden="true" className={s.summary}>
            <div className={s.heroSkeleton}>
              <i />
              <i />
            </div>
          </div>
          <div className={s.payment}>
            <PaymentSkeleton />
          </div>
        </section>
      </div>
    </main>
  );
}
