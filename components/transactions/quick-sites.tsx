"use client";

import { useId } from "react";
import { TxLogo } from "@/components/expenses/tx-logo";
import { cn } from "@/lib/utils";

/** Company sites we use a lot: a tap fills the Website field. Company forms only (not the private wallet). */
/**
 * Grouped by kind (email/SMS, AI, hosting, payments, domains, work tools, marketing). The order is
 * also packed so every row has 3 that end flush (27 = 9 rows) on 375–430px phones. Adding one
 * changes the rows: check them.
 */
export const QUICK_SITES: { name: string; domain: string; logo?: string }[] = [
  // Email and SMS
  { name: "Twilio", domain: "twilio.com" },
  { name: "Resend", domain: "resend.com" },
  // AI
  { name: "Claude", domain: "claude.com" },
  { name: "Cursor", domain: "cursor.com" },
  { name: "ChatGPT", domain: "openai.com" },
  // Hosting and servers
  { name: "Contabo", domain: "contabo.com" },
  { name: "Hostinger", domain: "hostinger.com" },
  { name: "Vercel", domain: "vercel.com" },
  { name: "Hetzner", domain: "hetzner.com" },
  { name: "HostingPerTe", domain: "hostingperte.it" },
  // Payments
  { name: "Wise", domain: "wise.com" },
  { name: "PayPal", domain: "paypal.com" },
  { name: "Stripe", domain: "stripe.com" },
  // Domains
  { name: "GoDaddy", domain: "godaddy.com" },
  { name: "Cloudflare", domain: "cloudflare.com" },
  { name: "Namecheap", domain: "namecheap.com" },
  // Google's icon service has a wrong icon for OMPIC: use the one on its site.
  { name: "OMPIC", domain: "ompic.ma", logo: "https://www.ompic.ma/themes/custom/ompic/assets/images/favicon.png" },
  // Work tools
  { name: "Slack", domain: "slack.com" },
  { name: "Figma", domain: "figma.com" },
  { name: "GitHub", domain: "github.com" },
  { name: "Google", domain: "google.com" },
  { name: "Notion", domain: "notion.so" },
  { name: "Canva", domain: "canva.com" },
  // Marketing and SEO
  { name: "Accs Market", domain: "accsmarket.com" },
  { name: "Ahrefs", domain: "ahrefs.com" },
  { name: "Semrush", domain: "semrush.com" },
  { name: "SimilarWeb", domain: "similarweb.com" },
];

/** Google's icon service first (reliable for these brands), then the site's own favicon. */
function logoUrls(domain: string, logo?: string): string[] {
  const list = [`https://www.google.com/s2/favicons?domain=${domain}&sz=64`, `https://${domain}/favicon.ico`];
  return logo ? [logo, ...list] : list;
}

/** "https://www.figma.com/x" → "figma.com"; null while it is not a whole website yet. */
export function siteDomain(value: string): string | null {
  const v = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[/?#].*$/, "");
  return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(v) ? v : null;
}

/** The logo of a typed website (a quick site can have its own). */
export function siteLogoUrls(domain: string): string[] {
  return logoUrls(domain, QUICK_SITES.find((s) => s.domain === domain)?.logo);
}

/** Same text as a quick site? (ignores case, spaces, http(s):// and www.) */
function sameSite(value: string, domain: string): boolean {
  const v = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
  return v === domain;
}

/**
 * "Quick pick" under a Website field: logo + name buttons, all shown, several per row, rows end flush.
 * A tap puts the domain in the field; a tap on the picked one clears it.
 */
export function QuickSites({
  value,
  onPick,
  disabled,
  surface = "page",
}: {
  value: string;
  onPick: (domain: string) => void;
  disabled?: boolean;
  /** "panel" = inside a white panel or sheet: the buttons are gray so they still show. */
  surface?: "page" | "panel";
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-[8px]">
      <p id={labelId} className="px-[2px] text-[0.6875rem] font-medium text-(--sp-text-muted)">
        Quick pick
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        // All of them at once, several per row at their own size; each grows a little so rows end flush.
        className="flex flex-wrap gap-[8px]"
      >
        {QUICK_SITES.map((s) => {
          const on = sameSite(value, s.domain);
          return (
            <button
              key={s.domain}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => onPick(on ? "" : s.domain)}
              className={cn(
                "flex h-[40px] grow items-center justify-center gap-[8px] rounded-full pr-[14px] pl-[5px] text-[0.75rem] font-medium whitespace-nowrap transition outline-none select-none",
                "focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-[0.97] disabled:opacity-40",
                on
                  ? "bg-(--sp-text) text-(--sp-panel)"
                  : surface === "panel"
                    ? "bg-(--sp-soft) text-(--sp-text)"
                    : "bg-(--sp-panel) text-(--sp-text) lg:bg-(--sp-soft)"
              )}
            >
              <span className="flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-black [&_svg]:size-[14px]">
                <TxLogo logoUrls={logoUrls(s.domain, s.logo)} icon="globe" />
              </span>
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
