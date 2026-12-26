"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, errorMessage, fieldErrorText } from "@/lib/api";
import type { Category } from "@/lib/catalog-types";
import { formatMoney, parseAmountInput, type Transaction, type TxType } from "@/lib/transactions-types";
import { convertMoney, usdRateText, walletCurrencyOf, type WalletCurrency } from "@/lib/wallet-types";
import { CurrencySwitch, useWalletDefaults } from "@/components/wallet/currency-switch";
import { CategoryPicker } from "@/components/expenses/category-picker";
import { DuplicateSheet, type DuplicateMatch } from "./duplicate-sheet";
import { TxLogo } from "@/components/expenses/tx-logo";
import { AmountField, DateField, Segmented, SpButton, SpField, SpInput, SpTextarea, TxHero } from "@/components/spine-ui";
import { useDates } from "@/components/prefs/prefs-provider";
import { cn } from "@/lib/utils";
import { Rail } from "@/components/desktop/rail";
import { ProofPicker, proofFromRef, type ProofItem } from "./proof-picker";
import { SpLinkButton } from "./sp-link";
import { QuickSites, siteDomain, siteLogoUrls } from "@/components/transactions/quick-sites";

const MAX_DESCRIPTION = 200;
/** Same limit as parseAmountInput: up to 10 whole digits. */
const MAX_WHOLE = 9_999_999_999;

/**
 * Read the amount text the same way parseAmountInput does ("1 234,5" ok),
 * but also allow 0 and empty. Returns whole units and cents, or null when
 * the text is not a number.
 */
function splitAmount(raw: string): { whole: number; cents: number } | null {
  const cleaned = raw
    .trim()
    .replace(/[\s ']/g, "")
    .replace(",", ".");
  if (cleaned === "") return { whole: 0, cents: 0 };
  const m = /^(\d{0,10})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!m) return null;
  return { whole: Number(m[1] || "0"), cents: Number((m[2] ?? "").padEnd(2, "0")) };
}

/** +1 / −1 whole unit, cents kept, never below 0. "12.50" +1 → "13.50"; "" +1 → "1". */
function stepAmount(raw: string, delta: 1 | -1): string {
  const parts = splitAmount(raw);
  if (!parts || parts.whole + delta < 0) return raw;
  const whole = Math.min(MAX_WHOLE, parts.whole + delta);
  return parts.cents ? `${whole}.${String(parts.cents).padStart(2, "0")}` : String(whole);
}

/** The fields a form can start from (an edited transaction, or a copied one). */
type Draft = Pick<Transaction, "type" | "amount" | "date" | "description" | "website" | "category" | "files"> & {
  id?: string;
  /** Wallet only: the item's own currency. */
  currency?: WalletCurrency;
};

/**
 * Add or edit a transaction (company or private wallet).
 * Company: Save stays off until amount, date, category and at least one
 * uploaded proof are there. Wallet: the proof is optional.
 * `copyFrom` prefills a NEW transaction (no proof files, date = today).
 * `occurrence` = a repeat-expense reminder being saved: its date is used and
 * its id goes in the POST ("recurringOccurrenceId"), so the reminder is done.
 */
/**
 * Next 16 keeps visited pages alive (React Activity, hidden) and shows the
 * SAME form again on the next "+". After a successful save we start over:
 * when the page is hidden, the form gets a new key, so the next visit is
 * empty (defaults only) with a working Save. A draft left without saving
 * is kept, as before. Opening another item (edit B after A) also starts a
 * fresh form, filled from that item. (See next/dist/docs: preserving-ui-state.)
 */
export function TransactionForm(props: ComponentProps<typeof TransactionFormBody>) {
  const [round, setRound] = useState(0);
  const savedRef = useRef(false);
  // Runs when Activity hides the page (and on a real unmount, where it does nothing).
  useLayoutEffect(
    () => () => {
      if (savedRef.current) {
        savedRef.current = false;
        setRound((n) => n + 1);
      }
    },
    [],
  );
  // The page can be reused for another item (edit B after A, copy of another
  // one): a new item = a new form, filled from that item.
  const item = `${props.transaction?.id ?? "new"}|${props.copyFrom?.id ?? ""}|${props.occurrence?.id ?? ""}|${props.startType ?? ""}|${props.startAtProof ? "proof" : ""}`;
  return (
    <TransactionFormBody
      key={`${round}|${item}`}
      {...props}
      onSaved={() => {
        savedRef.current = true;
      }}
    />
  );
}

function TransactionFormBody({
  transaction,
  copyFrom,
  categories,
  today,
  scope = "company",
  cancelHref,
  occurrence,
  closeHref,
  startType,
  startAtProof,
  onSaved,
}: {
  /** New: where "Cancel" goes on desktop (a phone has the × in the header). */
  closeHref?: string;
  /** New: Expense or Income to start with (?type=INCOME). */
  startType?: TxType;
  /** New: go to the proof first ("Add a receipt"). */
  startAtProof?: boolean;
  /** Called after a successful save (the wrapper then starts a fresh form). */
  onSaved?: () => void;
  /** null = new transaction. */
  transaction: Draft | null;
  copyFrom?: Draft | null;
  categories: Category[];
  /** Today "YYYY-MM-DD" in the user's zone: the latest allowed date. */
  today: string;
  scope?: "company" | "wallet";
  /** Edit: a "Cancel" link next to Save (back to the transaction). */
  cancelHref?: string;
  /** New from a repeat-expense reminder: its id and the date to start with. */
  occurrence?: { id: string; date: string } | null;
}) {
  const router = useRouter();
  const ids = useId();
  const dates = useDates();
  const base = transaction ?? copyFrom ?? null;
  const wallet = scope === "wallet";
  const apiPath = wallet ? "/wallet/transactions" : "/transactions";
  // Wallet only: MAD / USD per item. Starts on the item's own (edit / copy), else my default.
  const walletDefaults = useWalletDefaults();
  const [currency, setCurrency] = useState<WalletCurrency>(
    base?.currency ? walletCurrencyOf(base.currency) : walletDefaults.currency,
  );
  const [type, setType] = useState<TxType>(base?.type ?? startType ?? "EXPENSE");
  const [amountText, setAmountText] = useState(base?.amount ?? "");
  const [date, setDate] = useState(transaction?.date ?? occurrence?.date ?? today);
  const [description, setDescription] = useState(base?.description ?? "");
  const [website, setWebsite] = useState(base?.website ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(base?.category.id ?? null);
  // A copy never takes the proof files (they belong to the original).
  const [proofs, setProofs] = useState<ProofItem[]>((transaction?.files ?? []).map(proofFromRef));
  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);
  const [touched, setTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ field: string; text: string } | null>(null);

  // The chosen category stays in the list even if archived since.
  const all: Category[] =
    base && !categories.some((c) => c.id === base.category.id) ? [...categories, base.category] : categories;
  // Only categories of the chosen type (expense / income). No kind = expense (older answers).
  const kindOf = (c: Category): TxType => c.kind ?? "EXPENSE";
  const pickerCategories = all.filter(
    (c) => kindOf(c) === type || (c.id === transaction?.category.id && c.id === categoryId),
  );

  function changeType(next: TxType) {
    setType(next);
    // A category of the other kind no longer fits.
    const chosen = all.find((c) => c.id === categoryId);
    if (chosen && kindOf(chosen) !== next) setCategoryId(null);
    if (fieldError?.field === "categoryId") setFieldError(null);
  }

  const proofBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!startAtProof) return;
    const button = proofBox.current?.querySelector<HTMLButtonElement>("button:last-of-type");
    button?.focus();
    button?.scrollIntoView({ block: "center" });
  }, [startAtProof]);

  const chosen = all.find((c) => c.id === categoryId);
  // The preview's logo: half a second after the last key, not a new picture for each letter.
  const [logoDomain, setLogoDomain] = useState(() => siteDomain(base?.website ?? ""));
  useEffect(() => {
    const t = setTimeout(() => setLogoDomain(siteDomain(website)), 500);
    return () => clearTimeout(t);
  }, [website]);

  const amount = parseAmountInput(amountText);
  const amountParts = splitAmount(amountText);
  const futureDate = date > today;
  const doneProofs = proofs.filter((p) => p.status === "done" && p.ref);
  const uploading = proofs.some((p) => p.status === "uploading");
  const proofOk = wallet || doneProofs.length > 0;
  const ready = Boolean(amount && date && !futureDate && categoryId && proofOk && !uploading);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (!ready || !amount || !categoryId) return;
    await save(false);
  }

  /** Save; `confirmDuplicate` = the user said "Save anyway". */
  async function save(confirmDuplicate: boolean) {
    if (!amount || !categoryId) return;
    setError(null);
    setFieldError(null);
    setPending(true);
    const body = {
      type,
      amount,
      date,
      description: description.trim(),
      // Always sent: PUT replaces everything, so an empty field removes it.
      website: website.trim() || null,
      categoryId,
      fileIds: doneProofs.map((p) => p.ref!.id),
      // The company has no currency (always USD).
      ...(wallet ? { currency } : {}),
      ...(transaction?.id ? {} : { confirmDuplicate }),
      ...(!transaction?.id && occurrence ? { recurringOccurrenceId: occurrence.id } : {}),
    };
    try {
      const saved = transaction?.id
        ? await api<{ id: string }>(`${apiPath}/${encodeURIComponent(transaction.id)}`, { method: "PUT", body })
        : await api<{ id: string }>(apiPath, { method: "POST", body });
      setDuplicates(null);
      onSaved?.();
      router.replace(`${apiPath}/${encodeURIComponent(saved?.id ?? transaction!.id!)}`);
      router.refresh();
    } catch (err) {
      setPending(false);
      if (err instanceof ApiError && err.code === "possible_duplicate") {
        // Same type + amount + date already saved: ask first.
        setDuplicates((err.data?.matches as DuplicateMatch[] | undefined) ?? []);
      } else if (err instanceof ApiError && err.code === "future_date")
        setFieldError({ field: "date", text: err.message });
      else if (err instanceof ApiError && err.field === "categoryId")
        // "this is an expense category; pick …": the backend's words under the category.
        setFieldError({ field: err.field, text: fieldErrorText(err) });
      else if (err instanceof ApiError && err.field) setFieldError({ field: err.field, text: err.message });
      else setError(errorMessage(err));
    }
  }

  const showAmountError = (touched || amountText !== "") && !amount;
  const errorFor = (field: string) => (fieldError?.field === field ? fieldError.text : null);

  const amountError = showAmountError ? "Enter an amount, like 12.50 or 12,50." : errorFor("amount");
  // Wallet, other currency than my default: "≈ 20,000.00 MAD in your totals (1 USD = 10.00 MAD)".
  const inTotals =
    wallet && amount && !amountError && currency !== walletDefaults.currency
      ? `≈ ${formatMoney(
          convertMoney(Number(amount), currency, walletDefaults.currency, walletDefaults.usdRate),
          undefined,
          walletDefaults.currency,
        )} in your totals (${usdRateText(walletDefaults.usdRate)})`
      : null;
  const websiteError = fieldError?.field === "website" ? "Enter a website like example.com." : null;
  const dateError = futureDate ? "The date can't be in the future." : errorFor("date");
  const categoryError = touched && !categoryId ? "Pick a category." : errorFor("categoryId");
  const proofField = (
    <SpField label="Proof" optional={wallet}>
      <ProofPicker items={proofs} onChange={setProofs} invalid={touched && !proofOk} optional={wallet} />
    </SpField>
  );
  const saveLabel = pending
    ? "Saving…"
    : uploading
      ? "Uploading proof…"
      : transaction
        ? "Save changes"
        : type === "INCOME"
          ? "Save income"
          : "Save expense";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[16px]" noValidate>
      {error && (
        <p
          role="alert"
          className="rounded-[16px] bg-[color-mix(in_oklab,var(--sp-danger)_10%,transparent)] px-[16px] py-[12px] text-[0.8125rem] leading-snug text-(--sp-danger)"
        >
          {error}
        </p>
      )}

      <Rail
        label="Type"
        value={type}
        onChange={(v) => changeType(v as TxType)}
        items={[
          { value: "EXPENSE", label: "Expense", text: "Out" },
          { value: "INCOME", label: "Income", text: "In" },
        ]}
      />
      <Segmented
        className="lg:hidden"
        label="Type"
        value={type}
        onValueChange={(v) => changeType(v as TxType)}
        items={[
          { value: "EXPENSE", label: "Expense" },
          { value: "INCOME", label: "Income" },
        ]}
      />

      {/* Desktop, three columns (desktop.css, .dk-form): the fields and the proof | the quick picks | the category, what
          Save will write, and the buttons. A phone: one column ("contents" = no box), in the order of `order-…`. */}
      <div className="dk-form contents" data-two={wallet ? "" : undefined}>
          <div className="dk-form-main contents">
            {wallet && <CurrencySwitch value={currency} onChange={setCurrency} />}

            <div className="space-y-[8px]">
              <AmountField
                id={`${ids}-amount`}
                symbol={wallet && currency === "MAD" ? "MAD" : "$"}
                placeholder="0.00"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                onStep={(delta) => setAmountText((text) => stepAmount(text, delta))}
                canDecrement={Boolean(amountParts && amountParts.whole >= 1)}
                canIncrement={Boolean(amountParts && amountParts.whole < MAX_WHOLE)}
                aria-invalid={Boolean(amountError) || undefined}
                aria-describedby={amountError ? `${ids}-amount-error` : undefined}
                className={cn(amountError && "ring-2 ring-(--sp-danger)")}
              />
              {amountError && (
                <p id={`${ids}-amount-error`} className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-danger)">
                  {amountError}
                </p>
              )}
              {inTotals && (
                <p
                  className="text-center text-[0.75rem] leading-snug text-(--sp-text-muted) tabular-nums"
                  aria-live="polite"
                >
                  {inTotals}
                </p>
              )}
            </div>

              {/* Desktop: the date and the website on one line, the description under them. */}
              <div className="dk-form-pair contents">
              <div data-testid="tx-date">
                <DateField
                  label="Date"
                  value={date || null}
                  onChange={(day) => setDate(day ?? "")}
                  max={today}
                  today={today}
                  format={dates.day}
                  error={dateError ?? undefined}
                />
              </div>

              <SpField
                className="dk-form-text"
                label="Description"
                htmlFor={`${ids}-description`}
                error={errorFor("description") ?? undefined}
                aside={
                  <span
                    id={`${ids}-left`}
                    className="hidden shrink-0 text-[0.6875rem] text-(--sp-text-muted) tabular-nums lg:block"
                  >
                    {MAX_DESCRIPTION - description.length} left
                  </span>
                }
              >
                {/* One line on a phone, like the other inputs; on desktop it takes the free height of the column. */}
                <SpTextarea
                  id={`${ids}-description`}
                  rows={1}
                  autoComplete="off"
                  className="block max-lg:h-[52px] max-lg:min-h-[52px] max-lg:overflow-hidden max-lg:pt-[15px] max-lg:pb-[13px] max-lg:leading-[24px] max-lg:whitespace-nowrap"
                  placeholder="e.g. Taxi to the client"
                  maxLength={MAX_DESCRIPTION}
                  value={description}
                  // The text is one line in the list: Enter saves (like in the other inputs), pasted lines become spaces.
                  onChange={(e) => setDescription(e.target.value.replace(/[\r\n]+/g, " "))}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    e.currentTarget.form?.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
                  }}
                  aria-invalid={Boolean(errorFor("description")) || undefined}
                  aria-describedby={`${ids}-left`}
                />
              </SpField>

            <SpField
              className="dk-form-site"
              label="Website"
              htmlFor={`${ids}-website`}
              optional
              hint="We show the shop's logo."
              error={websiteError ?? undefined}
            >
              <SpInput
                id={`${ids}-website`}
                name="website"
                type="text"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="e.g. amazon.com"
                maxLength={2048}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                aria-invalid={Boolean(websiteError) || undefined}
              />
            </SpField>
              </div>
            <div ref={proofBox} className="dk-proof max-lg:order-3">
              {proofField}
            </div>
          </div>

        {wallet ? null : (
          <div className="dk-form-quick max-lg:order-1">
            <QuickSites value={website} onPick={setWebsite} />
          </div>
        )}

        <div className="dk-form-end contents">
          <div className="dk-form-cat space-y-[8px] max-lg:order-2">
            <CategoryPicker
              categories={pickerCategories}
              value={categoryId}
              onChange={(id) => {
                setCategoryId(id);
                if (fieldError?.field === "categoryId") setFieldError(null);
              }}
              invalid={Boolean(categoryError)}
            />
            {categoryError && (
              <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-danger)">{categoryError}</p>
            )}
          </div>

          {/* Desktop: what Save will write, as the card you get when you open it. */}
          <section aria-label={transaction ? "After saving" : "Preview"} className="hidden lg:block">
            <TxHero
              className="dk-form-card"
              tone={wallet ? "wallet" : undefined}
              icon={<TxLogo logoUrls={logoDomain ? siteLogoUrls(logoDomain) : null} icon={chosen?.icon ?? "receipt"} />}
              tag={wallet ? "Personal wallet" : "Company"}
              title={description.trim() || chosen?.name || (type === "INCOME" ? "New income" : "New expense")}
              meta={[chosen?.name ?? "No category yet", date ? dates.day(date) : null].filter(Boolean).join(" · ")}
              amount={formatMoney(amount ?? 0, type === "INCOME" ? "+" : "-", wallet ? currency : undefined)}
              kind={type === "INCOME" ? "Income" : "Expense"}
            />
          </section>

          {/* Forms have no dock: the main button sits in a bar at the bottom (thumb zone). */}
          <div className="dk-save max-lg:order-4 sticky bottom-0 z-10 -mx-(--sp-gutter) bg-linear-to-t from-(--sp-bg) from-70% to-transparent px-(--sp-gutter) pt-[20px] pb-[calc(env(safe-area-inset-bottom)+12px)]">
            {cancelHref ? (
              <div className="grid grid-cols-[1fr_2fr] gap-[8px]">
                <SpLinkButton href={cancelHref} variant="secondary" size="lg">
                  Cancel
                </SpLinkButton>
                <SpButton type="submit" disabled={!ready || pending}>
                  {saveLabel}
                </SpButton>
              </div>
            ) : (
              <div className={closeHref ? "lg:grid lg:grid-cols-[1fr_2fr] lg:gap-[8px]" : undefined}>
                {closeHref ? (
                  <SpLinkButton href={closeHref} variant="secondary" size="lg" className="hidden lg:inline-flex">
                    Cancel
                  </SpLinkButton>
                ) : null}
                <SpButton type="submit" className="w-full" disabled={!ready || pending}>
                  {saveLabel}
                </SpButton>
              </div>
            )}
          </div>
        </div>
      </div>
      <DuplicateSheet
        matches={duplicates}
        pending={pending}
        type={type}
        amount={amount}
        wallet={wallet}
        currency={wallet ? currency : undefined}
        onCancel={() => setDuplicates(null)}
        onSaveAnyway={() => void save(true)}
      />
    </form>
  );
}
