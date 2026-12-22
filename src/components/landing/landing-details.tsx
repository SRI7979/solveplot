import Link from "next/link";
import { Plus } from "lucide-react";
import { BRAND } from "@/lib/brand";
import DesmoLogo from "@/components/desmo-logo";

export function LandingFooter() {
  return <footer className="site-footer">
    <div className="footer-top">
      <div className="footer-brand">
        <DesmoLogo />
        <p>SAT Math help using the Desmos calculator</p>
        <span className="prototype-label">Independent of Desmos</span>
      </div>
      <div><h3>Product</h3><Link href="/solve">Solver</Link><Link href="/history">History</Link><Link href="/tricks">Saved tricks</Link></div>
      <div><h3>Resources</h3><Link href="/faq">FAQ</Link><a href="https://www.desmos.com/calculator" target="_blank" rel="noreferrer">Desmos calculator</a><a href={BRAND.contact.href}>Contact support</a></div>
      <div><h3>Project</h3><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link><a href="#project-notices">Attribution &amp; licenses</a></div>
    </div>
    <div className="footer-notices" id="project-notices">
      <details><summary>Attribution &amp; third-party licenses <Plus size={14} aria-hidden="true" /></summary><p>{BRAND.name} is independent of Desmos. Desmos retains ownership of its calculator and trademarks. Open-source software used here includes <a href="https://github.com/facebook/react/blob/main/LICENSE">React (MIT)</a>, <a href="https://github.com/vercel/next.js/blob/canary/license.md">Next.js (MIT)</a>, <a href="https://github.com/KaTeX/KaTeX/blob/main/LICENSE">KaTeX (MIT)</a>, and <a href="https://lucide.dev/license">Lucide (ISC)</a>. Their respective licenses apply.</p></details>
      <details id="how-desmo-works"><summary>How {BRAND.name} works <Plus size={14} aria-hidden="true" /></summary><p>When you upload a screenshot, {BRAND.name} sends it to an AI model to read the question and propose methods. Calculator entries are checked before being shown. Your solved questions are saved to your account’s History. The embedded calculator is provided by Desmos and is subject to its policies.</p></details>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} {BRAND.name}</span><a href="#top">Back to top ↑</a></div>
  </footer>;
}
