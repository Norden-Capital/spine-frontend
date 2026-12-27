"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AmountField,
  DateField,
  FilterChip,
  IconAdd,
  IconButton,
  IconDelete,
  IconReceipt,
  Segmented,
  SpButton,
  SpField,
  SpInput,
  SpPanel,
  SpSelect,
  SpTextarea,
  TxHero,
  CATEGORY_ICON_MAP,
} from "@/components/spine-ui";
import { api, ApiError, errorMessage, fieldErrorText } from "@/lib/api";
import type { Category } from "@/lib/catalog-types";
import { groupByParent } from "@/lib/catalog-types";
import { useDates } from "@/components/prefs/prefs-provider";
import {
  aboutDay,
  balanceApiPath,
  balancePath,
  defaultNextCut,
  DEFAULT_REMIND_DAYS,
  MAX_REMIND_DAYS,
  REMIND_MAX,
  REMIND_MIN,
  REMIND_PRESETS,
  remindWords,
  UNIT_LIMITS,
  FREQUENCY_PRESETS,
  guessEmptyDate,
  inWords,
  MAX_CUTS,
  monthlyCost,
  type Balance,
  type BalanceCut,
  type BalanceUnit,
  type BalanceInput,
} from "@/lib/balances-types";
import { daysBetween, shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { SpLinkButton } from "@/components/transactions/sp-link";
import { ConfirmSheet } from "@/components/admin/confirm-sheet";
import { TxLogo } from "@/components/expenses/tx-logo";
import { QuickSites, siteDomain, siteLogoUrls } from "@/components/transactions/quick-sites";
import { ProofPicker, type ProofItem } from "@/components/transactions/proof-picker";

const MONEY_ICON = <span className="text-[1rem] font-medium text-(--sp-text-muted)">$</span>;
const GlobeIcon = CATEGORY_ICON_MAP.globe;

/** "12", "12.5", "1 234,50" → "12.50"; 0 allowed when `zero`; null = not a number. */
function money(raw: string, zero = false): string | null {
  const cleaned = raw.trim().replace(/[\s ']/g, "").replace(",", ".");
  if (!/^\d{1,10}(\.\d{0,2})?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!(n > 0) && !(zero && n === 0)) return null;
  return n.toFixed(2);
}

/** "50" +1 → "60" (steps of 10, never below 0). */
function step(raw: string, delta: 1 | -1): string {
  const n = Number((raw || "0").replace(",", ".")) || 0;
  return String(Math.max(0, Math.round((n + delta * 10) * 100) / 100));
}

/** Custom: "A month" (N times a month), Days, Weeks; Months / Years only for a balance saved that way. */
function kindItems(kind: BalanceUnit) {
  const items = [
    { value: "TIMES_A_MONTH", label: "A month" },
    { value: "DAY", label: "Days" },
    { value: "WEEK", label: "Weeks" },
  ];
  if (kind === "MONTH") items.push({ value: "MONTH", label: "Months" });
  if (kind === "YEAR") items.push({ value: "YEAR", label: "Years" });
  return items;
}

const UNIT_WORD: Record<BalanceUnit, [string, string]> = {
  TIMES_A_MONTH: ["time a month", "times a month"],
  DAY: ["day", "days"],
  WEEK: ["week", "weeks"],
  MONTH: ["month", "months"],
  YEAR: ["year", "years"],
};

/** One cut in the form. `id` = a saved cut (its series is kept on save). */
type CutState = {
  key: number;
  id?: string;
  label: string;
  amount: string;
  kind: BalanceUnit;
  count: number;
  countText: string;
  custom: boolean;
  nextCut: string | null;
  /** The user picked the day (else it follows "How often"). */
  nextTouched: boolean;
};

let cutKey = 0;

function savedCut(c: BalanceCut): CutState {
  return {
    key: ++cutKey,
    id: c.id,
    label: c.label ?? "",
    amount: Number(c.amount).toFixed(2),
    kind: c.unit,
    count: c.every,
    countText: String(c.every),
    custom: !FREQUENCY_PRESETS.some((p) => p.unit === c.unit && p.every === c.every),
    nextCut: c.nextCut,
    nextTouched: true,
  };
}

function newCut(today: string): CutState {
  return {
    key: ++cutKey,
    label: "",
    amount: "",
    kind: "MONTH",
    count: 1,
    countText: "1",
    custom: false,
    nextCut: defaultNextCut(today, "MONTH", 1),
    nextTouched: false,
  };
}

/** A 400 like "cuts[1].amount: must be above 0" → "Cut 2: Must be above 0" (just the text with 1 cut). */
function saveErrorText(err: ApiError, many: boolean): string {
  const raw = typeof err.data?.message === "string" ? err.data.message : "";
  const m = /^cuts\[(\d+)\](?:\.[\w.]+)?:\s*([\s\S]*)$/.exec(raw);
  if (!m || !m[2]) return fieldErrorText(err);
  const text = m[2].charAt(0).toUpperCase() + m[2].slice(1);
  return many ? `Cut ${Number(m[1]) + 1}: ${text}` : text;
}

type Props = {
  /** null = a new balance. */
  balance: Balance | null;
  /** Active categories (expense ones are offered). */
  categories: Category[];
  today: string;
};

/**
 * Next keeps visited pages alive (hidden). After a save the form starts over
 * on the next visit (new key once the page is hidden), like the transaction form.
 */
export function BalanceForm(props: Props) {
  const [round, setRound] = useState(0);
  const savedRef = useRef(false);
  useLayoutEffect(
    () => () => {
      if (savedRef.current) {
        savedRef.current = false;
        setRound((n) => n + 1);
      }
    },
    []
  );
  return (
    <BalanceFormBody
      key={`${round}|${props.balance?.id ?? "new"}`}
      {...props}
      onSaved={() => {
        savedRef.current = true;
      }}
    />
  );
}

function BalanceFormBody({ balance, categories, today, onSaved }: Props & { onSaved: () => void }) {
  const router = useRouter();
  const dates = useDates();
  const fmt = { today, dateFormat: dates.settings.dateFormat };
  const edit = balance !== null;

  const [name, setName] = useState(balance?.name ?? "");
  const [website, setWebsite] = useState(balance?.website ?? "");
  const [categoryId, setCategoryId] = useState(balance?.category.id ?? "");
  // Create only: the first top-up (a company expense with a required proof).
  const [start, setStart] = useState("");
  const [startDay, setStartDay] = useState<string | null>(today);
  const [proofs, setProofs] = useState<ProofItem[]>([]);
  const [cuts, setCuts] = useState<CutState[]>(() =>
    balance && balance.cuts.length > 0 ? balance.cuts.map(savedCut) : [newCut(today)]
  );
  const [lowLimit, setLowLimit] = useState(balance?.lowLimit ? Number(balance.lowLimit).toFixed(2) : "");
  const [remindDays, setRemindDays] = useState<number[]>(() => sortDays(balance?.remindDays ?? DEFAULT_REMIND_DAYS));
  const [note, setNote] = useState(balance?.note ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Expense categories, "Main › Sub", subcategories under their main.
  const options = useMemo(() => {
    const list = categories.filter((c) => !c.archived && (c.kind ?? "EXPENSE") === "EXPENSE");
    const byId = new Map(list.map((c) => [c.id, c]));
    const opts = groupByParent(list).map(({ item, child }) => ({
      value: item.id,
      label: child && item.parentId ? `${byId.get(item.parentId)?.name ?? ""} › ${item.name}` : item.name,
    }));
    // Edit: keep the saved category even if it is archived now.
    if (balance && !opts.some((o) => o.value === balance.category.id)) {
      opts.unshift({ value: balance.category.id, label: balance.category.name });
    }
    return opts;
  }, [categories, balance]);

  const many = cuts.length > 1;
  const cutValues = cuts.map((c) => money(c.amount));
  const cutsReady = cuts.every((c, i) => !!cutValues[i] && !!c.nextCut && c.count >= UNIT_LIMITS[c.kind].min);
  // The low limit must be at least the biggest cut (with 1 cut: "the cut").
  const biggest = cutValues.reduce((m, v) => Math.max(m, v ? Number(v) : 0), 0);
  const cutWord = many ? "the biggest cut" : "the cut";
  const startValue = edit ? Number(balance.guess).toFixed(2) : money(start);
  const done = proofs.filter((p) => p.status === "done" && p.ref);
  const uploading = proofs.some((p) => p.status === "uploading");
  const topUpReady = edit || (!!startDay && done.length > 0 && !uploading);
  const categoryText = options.find((o) => o.value === categoryId)?.label ?? "";
  const lowValue = lowLimit.trim() ? money(lowLimit) : null;
  const lowBelowCut = lowValue !== null && biggest > 0 && Number(lowValue) < biggest;
  const lowBad = (lowLimit.trim() !== "" && lowValue === null) || lowBelowCut;
  const ready = name.trim() !== "" && !!categoryId && cutsReady && startValue !== null && !lowBad && topUpReady;

  const patchCut = (key: number, patch: Partial<CutState>) =>
    setCuts((list) => list.map((c) => (c.key === key ? { ...c, ...patch } : c)));

  // The total box (2+ cuts): the month cost of the typed cuts and the soonest one.
  const typed = cuts
    .map((c, i) => ({ c, v: cutValues[i] }))
    .filter((x): x is { c: CutState; v: string } => !!x.v);
  const typedMonth = typed.reduce((t, { c, v }) => t + monthlyCost(Number(v), c.kind, c.count), 0);
  const soonest = typed
    .filter(({ c }) => !!c.nextCut)
    .reduce<{ c: CutState; v: string } | null>((best, x) => (!best || x.c.nextCut! < best.c.nextCut! ? x : best), null);

  // Live preview of the guess (all cuts typed).
  const preview = (() => {
    if (!cutsReady) return null;
    const month = cuts.reduce((t, c, i) => t + monthlyCost(Number(cutValues[i]), c.kind, c.count), 0);
    const plans = cuts.map((c, i) => ({ amount: Number(cutValues[i]), unit: c.kind, every: c.count, nextCut: c.nextCut! }));
    const empty = startValue !== null ? guessEmptyDate(Number(startValue), plans, today) : null;
    let line = "";
    if (empty) {
      const days = daysBetween(today, empty);
      line = Number(startValue) <= 0 ? "Empty now" : days <= 0 ? "Runs out today" : `Runs out in ${inWords(days)}, ${aboutDay(empty, fmt)}`;
    }
    return { month, line };
  })();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || pending) return;
    setPending(true);
    setError(null);
    const body: BalanceInput = {
      name: name.trim(),
      website: website.trim() || null,
      categoryId,
      ...(edit ? {} : { startAmount: startValue!, date: startDay!, fileIds: done.map((p) => p.ref!.id) }),
      cuts: cuts.map((c, i) => ({
        ...(c.id ? { id: c.id } : {}),
        // The label shows only with 2+ cuts.
        label: many ? c.label.trim() || null : null,
        amount: cutValues[i]!,
        unit: c.kind,
        every: c.count,
        nextCut: c.nextCut,
      })),
      lowLimit: lowValue,
      remindDays: sortDays(remindDays),
      note: note.trim() || null,
    };
    try {
      const saved = await api<{ balance?: { id: string } }>(edit ? balanceApiPath(balance.id) : balanceApiPath(), {
        method: edit ? "PUT" : "POST",
        body,
      });
      onSaved();
      setPending(false);
      router.replace(balancePath(saved?.balance?.id ?? balance!.id));
      router.refresh();
    } catch (err) {
      setPending(false);
      setError(
        err instanceof ApiError && err.status === 400 && err.code !== "proof_required" && err.code !== "future_date"
          ? saveErrorText(err, many)
          : errorMessage(err)
      );
    }
  }

  const domain = siteDomain(website);
  const category = categories.find((x) => x.id === categoryId);
  /** The fields of all cuts; the desktop has them in two halves. */
  const cutFields = (part: CutPart) =>
    cuts.map((c, i) => (
      <CutFields
        key={c.key}
        part={part}
        cut={c}
        n={i + 1}
        many={many}
        today={today}
        onChange={(patch) => patchCut(c.key, patch)}
        onRemove={() => setCuts((list) => (list.length > 1 ? list.filter((x) => x.key !== c.key) : list))}
      />
    ));
  const proof = (
    <>
      <ProofPicker items={proofs} onChange={setProofs} surface="panel" />
      {done.length === 0 && (
        <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
          Required. “Add balance” turns on once a proof is added.
        </p>
      )}
    </>
  );
  const noteBox = (
      <SpPanel className="dk-bf-note max-lg:order-5" title="Note" description="(optional)">
        <SpTextarea aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </SpPanel>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[16px]" noValidate data-testid="balance-form">
      {/* Desktop (desktop.css, .dk-bf): the account, the amount and day of each cut, the proof and the note | the first
          top-up and how often | quick pick | the alerts, what it will be and the buttons. A phone: one column ("contents" = no box), in the order of `order-…`. */}
      <div className="dk-bf contents" data-edit={edit ? "" : undefined}>
      <div className="dk-bf-a contents">
      <SpPanel title="The account" className="dk-bf-account max-lg:order-1">
        <div className="dk-bf-pair space-y-[16px] lg:grid lg:grid-cols-2 lg:gap-x-[10px] lg:gap-y-[14px] lg:space-y-0">
          <SpField label="Name" htmlFor="b-name">
            <SpInput
              id="b-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="e.g. OpenAI API"
              autoComplete="off"
            />
          </SpField>
          <SpField label="Website" optional htmlFor="b-site" hint={<span className="lg:hidden">We show the site&apos;s logo, like on expenses.</span>}>
            <SpInput
              id="b-site"
              icon={<GlobeIcon aria-hidden />}
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              placeholder="e.g. openai.com"
              maxLength={255}
            />
          </SpField>
          {/* Desktop: a column of its own. */}
          <div className="lg:hidden">
            <QuickSites value={website} onPick={setWebsite} surface="panel" />
          </div>
          <div className="lg:col-span-2">
          <SpField label="Category" htmlFor="b-cat" hint="Recharges are saved as expenses in this category.">
            <SpSelect
              id="b-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              placeholder="Choose a category"
              options={options}
            />
          </SpField>
          </div>
        </div>
      </SpPanel>
      {/* Desktop: this half of the cuts and the proof are here; a phone has them in the panels below. */}
      <SpPanel title={many ? "The cuts" : "The cut"} className="max-lg:hidden">
        <div className="space-y-[14px]">{cutFields("amount")}</div>
      </SpPanel>
      {!edit && (
        <SpPanel title="Proof" className="max-lg:hidden">
          <div className="space-y-[8px]">{proof}</div>
        </SpPanel>
      )}
      {noteBox}
      </div>

      <div className="dk-bf-b contents">
      {!edit && (
        <SpPanel title="First top-up" className="max-lg:order-2">
          <div className="space-y-[16px]">
            <AmountField
              id="b-bal"
              className="lg:px-0 lg:pt-0 lg:pb-[6px]"
              label="Amount"
              symbol="$"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              onStep={(d) => setStart((v) => step(v, d))}
              canDecrement={(Number(start) || 0) >= 10}
            />
            <DateField label="Date" value={startDay} onChange={setStartDay} today={today} max={today} surface="panel" />
            <div className="space-y-[8px] lg:hidden">
              <p className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">Proof</p>
              {proof}
            </div>
            <div className="flex gap-[10px] rounded-[16px] bg-[color-mix(in_oklab,var(--sp-card-front)_12%,var(--sp-panel))] px-[14px] py-[12px]">
              <span className="mt-[1px] text-(--sp-card-front) [&_svg]:size-[18px]">
                <IconReceipt aria-hidden />
              </span>
              <p className="text-[0.75rem] leading-snug text-(--sp-text)">
                A <span className="font-semibold">{formatMoney(startValue ?? 0)}</span> company expense will be added:{" "}
                {[name.trim() ? `${name.trim()} recharge` : "Recharge", categoryText, website.trim()].filter(Boolean).join(" · ")}.
              </p>
            </div>
          </div>
        </SpPanel>
      )}
      <SpPanel title={<><span className="lg:hidden">The cuts</span><span className="max-lg:hidden">How often it is cut</span></>} className="max-lg:order-3" description={many ? "Each cut is taken on its own day." : undefined}>
        <div className="space-y-[16px]">
          {edit && (
            <p className="rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-2)">
              Guessed now: <span className="font-semibold text-(--sp-text)">{formatMoney(balance.guess)}</span>. To
              change it, use “Fix the real balance” on the balance page.
            </p>
          )}
          <div className="space-y-[16px] lg:hidden">{cutFields("all")}</div>
          <div className="space-y-[16px] max-lg:hidden">{cutFields("often")}</div>
          <SpButton
            type="button"
            variant="secondary"
            icon={<IconAdd aria-hidden />}
            className="w-full"
            disabled={cuts.length >= MAX_CUTS}
            onClick={() => setCuts((list) => (list.length < MAX_CUTS ? [...list, newCut(today)] : list))}
            data-testid="balance-add-cut"
          >
            Add a cut
          </SpButton>
          {cuts.length >= MAX_CUTS && (
            <p className="-mt-[8px] px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">Up to {MAX_CUTS} cuts.</p>
          )}
          {many && typed.length > 0 && (
            <p
              className="rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-2)"
              data-testid="balance-cuts-total"
            >
              <span className="font-semibold text-(--sp-text) tabular-nums">{formatMoney(typedMonth)} a month</span> · {cuts.length} cuts
              {soonest && (
                <>
                  <br />
                  Next cut: <span className="font-semibold text-(--sp-text) tabular-nums">{formatMoney(soonest.v)}</span> on{" "}
                  {shortDay(soonest.c.nextCut!, { ...fmt, weekday: true })}
                  {soonest.c.label.trim() ? ` · ${soonest.c.label.trim()}` : ""}
                </>
              )}
            </p>
          )}
        </div>
      </SpPanel>
      </div>

      <SpPanel className="dk-bf-q hidden lg:block">
        <QuickSites value={website} onPick={setWebsite} surface="panel" />
      </SpPanel>

      <SpPanel title="Alerts" className="dk-bf-l max-lg:order-4">
        <div className="space-y-[16px]">
          <SpField
            label="Low limit"
            optional
            htmlFor="b-limit"
            error={
              lowBelowCut
                ? `Must be at least ${cutWord} (${formatMoney(biggest)}).`
                : lowBad
                  ? "Please type an amount above 0, or leave it empty."
                  : undefined
            }
          >
            <SpInput
              id="b-limit"
              icon={MONEY_ICON}
              value={lowLimit}
              onChange={(e) => setLowLimit(e.target.value)}
              inputMode="decimal"
              placeholder="0.00"
              className="tabular-nums"
            />
            {/* Always shown (SpField hides its hint when there is an error). */}
            <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              {biggest > 0 ? `At least ${cutWord} (${formatMoney(biggest)}).` : `At least ${cutWord}.`} If the balance goes
              under one cut, the next payment can fail, so you get the alert in time.
            </p>
          </SpField>
          <RemindDays value={remindDays} onChange={setRemindDays} />
          <p className="rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-2)">
            Everyone in the company gets these alerts, also on their phone: {lowValue ? "below the limit, " : ""}
            {remindDays.length ? `${remindWords(remindDays)} before empty, ` : ""}and when it reaches $0.
          </p>
        </div>
      </SpPanel>

      <div className="dk-bf-p contents">
      {/* Live preview of the guess: white text only on the purple card. */}
      <div
        className="rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] py-[16px] text-(--sp-card-front-text) max-lg:order-6 lg:hidden"
        aria-live="polite"
        data-testid="balance-preview"
      >
        <p className="text-[0.75rem] leading-snug">With these numbers</p>
        <p className="mt-[6px] text-[1.25rem] leading-snug font-semibold tabular-nums">
          {preview ? `${formatMoney(preview.month)} a month` : "—"}
        </p>
        <p className="mt-[2px] text-[0.75rem] leading-snug">
          {preview
            ? [many ? `${cuts.length} cuts` : "", preview.line].filter(Boolean).join(" · ")
            : many
              ? "Type each cut and how often to see when it runs out."
              : "Type the cut and how often to see when it runs out."}
        </p>
      </div>

      {/* Desktop: the same as the card you get on the Balances page. */}
      <section aria-label="Preview" className="dk-bf-card hidden lg:block">
        <TxHero
          className="min-h-[187px]"
          icon={<TxLogo logoUrls={domain ? siteLogoUrls(domain) : null} icon={category?.icon ?? "receipt"} />}
          tag="Company"
          title={name.trim() || "New balance"}
          meta={
            preview
              ? [many ? `${cuts.length} cuts` : "", preview.line].filter(Boolean).join(" · ") || "Type the first top-up"
              : "Type the cut to see when it runs out"
          }
          amount={formatMoney(preview?.month ?? 0)}
          kind="a month"
        />
      </section>

      {error && (
        <p role="alert" className="max-lg:order-7 px-[4px] text-[0.8125rem] leading-snug text-(--sp-danger)">
          {error}
        </p>
      )}

      {edit && (
        <div className="max-lg:order-8">
          <DeleteBalance id={balance.id} name={balance.name} onDeleted={onSaved} />
        </div>
      )}

      <div className="dk-save max-lg:order-9 sticky bottom-0 z-10 -mx-(--sp-gutter) bg-linear-to-t from-(--sp-bg) from-70% to-transparent px-(--sp-gutter) pt-[20px] pb-[calc(env(safe-area-inset-bottom)+12px)]">
        <div className="grid grid-cols-[1fr_2fr] gap-[8px]">
          <SpLinkButton href={edit ? balancePath(balance.id) : "/balances"} variant="secondary" size="lg">
            Cancel
          </SpLinkButton>
          <SpButton type="submit" disabled={!ready || pending} data-testid="balance-save">
            {pending ? "Saving…" : edit ? "Save" : "Add balance"}
          </SpButton>
        </div>
      </div>
      </div>
      </div>
    </form>
  );
}

/** Biggest first, no duplicates. */
const sortDays = (days: number[]) => [...new Set(days)].sort((a, b) => b - a);

const dayLabel = (d: number) => (d === 1 ? "1 day" : `${d} days`);

/**
 * "Remind before it runs out": day chips (tap = on / off) and "Other…" for any day.
 * Up to 5 days, each from 1 to 365. A custom day stays as a chip, even when off.
 */
function RemindDays({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  // Days that are not presets, loaded or added here: they stay as chips while the form is open.
  const [extra, setExtra] = useState<number[]>(() => value.filter((d) => !REMIND_PRESETS.includes(d)));
  const [other, setOther] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [otherError, setOtherError] = useState<string | null>(null);
  const full = value.length >= MAX_REMIND_DAYS;
  const chips = sortDays([...REMIND_PRESETS, ...extra, ...value]);

  const toggle = (d: number) => {
    if (value.includes(d)) onChange(value.filter((x) => x !== d));
    else if (!full) onChange(sortDays([...value, d]));
  };

  function add() {
    const n = Number(otherText);
    if (!/^\d{1,3}$/.test(otherText) || n < REMIND_MIN || n > REMIND_MAX) {
      setOtherError(`Please type a number from ${REMIND_MIN} to ${REMIND_MAX}.`);
      return;
    }
    if (value.includes(n)) {
      setOtherError(`${dayLabel(n)} is already on.`);
      return;
    }
    if (full) {
      setOtherError(`Up to ${MAX_REMIND_DAYS} days. Turn one off first.`);
      return;
    }
    if (!REMIND_PRESETS.includes(n)) setExtra((list) => (list.includes(n) ? list : [...list, n]));
    onChange(sortDays([...value, n]));
    setOtherText("");
    setOtherError(null);
    setOther(false);
  }

  return (
    <div className="space-y-[8px]" role="group" aria-labelledby="b-remind-label" data-testid="balance-remind">
      <p id="b-remind-label" className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">
        Remind before it runs out
      </p>
      <div className="flex flex-wrap gap-[8px]">
        {chips.map((d) => (
          <FilterChip
            key={d}
            type="button"
            surface="panel"
            label={dayLabel(d)}
            active={value.includes(d)}
            disabled={full && !value.includes(d)}
            className="disabled:opacity-50"
            onClick={() => toggle(d)}
          />
        ))}
        <FilterChip
          type="button"
          surface="panel"
          label="Other…"
          active={other}
          aria-expanded={other}
          onClick={() => {
            setOther((o) => !o);
            setOtherError(null);
          }}
        />
      </div>
      {other && (
        <div className="space-y-[6px]">
          <div className="flex items-center gap-[10px] rounded-[16px] bg-(--sp-soft) p-[10px]">
            <SpInput
              aria-label="Days before"
              value={otherText}
              onChange={(e) => {
                setOtherText(e.target.value.replace(/\D/g, "").slice(0, 3));
                setOtherError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              inputMode="numeric"
              placeholder="5"
              autoFocus
              className="w-[84px] shrink-0 bg-(--sp-panel) px-[14px] text-center tabular-nums"
            />
            <span className="flex-1 text-[0.8125rem] text-(--sp-text-muted)">days before</span>
            <SpButton type="button" size="md" onClick={add} disabled={!otherText}>
              Add
            </SpButton>
          </div>
          {otherError && (
            <p role="alert" className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-danger)">
              {otherError}
            </p>
          )}
        </div>
      )}
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted) lg:hidden">
        Tap to turn a day on or off. Up to {MAX_REMIND_DAYS} days, from {REMIND_MIN} to {REMIND_MAX}.
      </p>
    </div>
  );
}

/** "all" = a phone. The desktop has two halves: the amount and the day in the first column, how often in the second. */
type CutPart = "all" | "amount" | "often";

/** One cut's fields. `many` = 2+ cuts: a "Cut N" header, a remove button and a label field. */
function CutFields({
  part,
  cut,
  n,
  many,
  today,
  onChange,
  onRemove,
}: {
  part: CutPart;
  cut: CutState;
  n: number;
  many: boolean;
  today: string;
  onChange: (patch: Partial<CutState>) => void;
  onRemove: () => void;
}) {
  const { kind, count, custom } = cut;
  const id = `${n === 1 ? "b-cut" : `b-cut-${n}`}${part === "all" ? "" : `-${part}`}`;
  const value = money(cut.amount);
  const limits = UNIT_LIMITS[kind];

  /** A new cut: "Next cut" follows the choice until the user picks a day. */
  const frequency = (k: BalanceUnit, c: number, extra: Partial<CutState> = {}) =>
    onChange({ kind: k, count: c, ...(cut.nextTouched ? {} : { nextCut: defaultNextCut(today, k, c) }), ...extra });

  function changeCount(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 3);
    if (!digits) return onChange({ countText: digits });
    const c = Math.min(limits.max, Math.max(limits.min, Number(digits)));
    frequency(kind, c, { countText: Number(digits) > limits.max ? String(c) : digits });
  }

  const nextCut = (
    <DateField
      label="Next cut"
      value={cut.nextCut}
      onChange={(d) => onChange({ nextCut: d, nextTouched: true })}
      hint={many || part !== "all" ? undefined : "Spine counts the cuts from this day."}
      today={today}
      surface="panel"
    />
  );

  return (
    <div className={many && n > 1 ? "space-y-[16px] border-t border-(--sp-divider) pt-[16px]" : "space-y-[16px]"} data-testid="balance-cut">
      {many && (
        <div className={part === "often" ? "" : "-my-[6px] flex items-center justify-between gap-[8px]"}>
          <p className="min-w-0 truncate text-[0.8125rem] leading-[1.5] font-semibold text-(--sp-text)">
            Cut {n}
            {part === "often" && cut.label.trim() ? <span className="font-normal text-(--sp-text-muted)"> · {cut.label.trim()}</span> : null}
          </p>
          {part === "often" ? null : <IconButton
            type="button"
            variant="ghost"
            label={`Remove cut ${n}`}
            icon={<IconDelete aria-hidden />}
            className="-mr-[10px] text-(--sp-text-muted)"
            onClick={onRemove}
          />}
        </div>
      )}
      {many && part !== "often" && (
        <SpField label="Label" optional htmlFor={`${id}-label`}>
          <SpInput
            id={`${id}-label`}
            value={cut.label}
            onChange={(e) => onChange({ label: e.target.value })}
            placeholder="e.g. Cloud VPS 4"
            maxLength={60}
            autoComplete="off"
          />
        </SpField>
      )}
      {part === "often" ? null : <div className={part === "all" ? undefined : "dk-bf-pair grid grid-cols-[1fr_1.25fr] items-start gap-[10px]"}>
      <SpField
        label={many ? "Amount" : "Each cut"}
        htmlFor={id}
        hint={many || part !== "all" ? undefined : "How much the account takes each time."}
        error={cut.amount.trim() !== "" && !value ? "Please type an amount above 0." : undefined}
      >
        <SpInput
          id={id}
          icon={MONEY_ICON}
          value={cut.amount}
          onChange={(e) => onChange({ amount: e.target.value })}
          inputMode="decimal"
          placeholder="0.00"
          className="tabular-nums"
        />
      </SpField>
      {part === "amount" ? nextCut : null}
      </div>}

      {/* How often: chips + Custom…, like the repeat expenses. */}
      {part === "amount" ? null : <div className="space-y-[8px]" role="group" aria-labelledby={`${id}-often-label`}>
        <p id={`${id}-often-label`} className={part === "often" ? "sr-only" : "px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)"}>
          How often{many ? <span className="sr-only">, cut {n}</span> : null}
        </p>
        <div className="chip-row">
          {FREQUENCY_PRESETS.map((p) => (
            <FilterChip
              key={p.label}
              type="button"
              surface="panel"
              label={p.label}
              active={!custom && kind === p.unit && count === p.every}
              onClick={() => frequency(p.unit, p.every, { custom: false, countText: String(p.every) })}
            />
          ))}
          <FilterChip
            type="button"
            surface="panel"
            label="Custom…"
            active={custom}
            onClick={() =>
              // "Once a month" opens as "1 time a month" (same cost), so the 3 kinds show.
              kind === "MONTH" && count === 1 ? frequency("TIMES_A_MONTH", 1, { custom: true }) : onChange({ custom: true })
            }
          />
        </div>
        {custom && (
          <div className="space-y-[10px] rounded-[16px] bg-(--sp-soft) p-[10px]">
            <Segmented
              label="Kind"
              surface="page"
              value={kind}
              onValueChange={(v) => {
                const k = v as BalanceUnit;
                const lim = UNIT_LIMITS[k];
                const c = Math.min(lim.max, Math.max(lim.min, count));
                frequency(k, c, { countText: String(c) });
              }}
              items={kindItems(kind)}
            />
            <div className="flex items-center gap-[10px]">
              {kind === "TIMES_A_MONTH" ? null : <span className="text-[0.8125rem] font-medium text-(--sp-text)">Every</span>}
              <SpInput
                aria-label="How many"
                value={cut.countText}
                onChange={(e) => changeCount(e.target.value)}
                onBlur={() => onChange({ countText: String(count) })}
                inputMode="numeric"
                className="w-[84px] shrink-0 bg-(--sp-panel) px-[14px] text-center tabular-nums"
              />
              <span className="text-[0.8125rem] text-(--sp-text-muted)">{UNIT_WORD[kind][count === 1 ? 0 : 1]}</span>
            </div>
            <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              {kind === "TIMES_A_MONTH"
                ? `${count} ${count === 1 ? "cut" : "cuts"} a month, about every ${Math.max(1, Math.round(30.44 / count))} days.`
                : `From ${limits.min} to ${limits.max} ${UNIT_WORD[kind][1]}.`}
            </p>
          </div>
        )}
      </div>}

      {part === "all" ? nextCut : null}
    </div>
  );
}

/** Delete = move to the trash (everyone). Only the owner sees the trash and restores. */
function DeleteBalance({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await api(balanceApiPath(id), { method: "DELETE" });
      onDeleted();
      // The page stays alive (hidden): close the sheet now, so Back never shows "Moving…".
      setPending(false);
      setOpen(false);
      router.replace("/balances");
      router.refresh();
    } catch (err) {
      setPending(false);
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <SpButton
        type="button"
        variant="danger"
        className="w-full"
        icon={<IconDelete aria-hidden />}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        data-testid="balance-delete"
      >
        Delete balance
      </SpButton>
      <ConfirmSheet
        open={open}
        onOpenChange={setOpen}
        title={`Move "${name}" to trash?`}
        text="It goes to the trash and its alerts stop. Only the owner can restore it. Expenses already saved stay."
        confirm="Move to trash"
        destructive
        busy={pending}
        busyLabel="Moving…"
        error={error}
        onConfirm={() => void confirm()}
      />
    </>
  );
}
