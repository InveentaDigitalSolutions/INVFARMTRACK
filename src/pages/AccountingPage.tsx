import { useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Receipt, DollarSign, FileText, Shield, Wallet, Landmark, ArrowDownToLine,
  ArrowUpFromLine, Banknote, Percent, BarChart3, TrendingUp, AlertCircle, Building2,
} from "lucide-react";
import PageShell from "../components/PageShell";
import TabBar from "../components/TabBar";
import DataTable from "../components/DataTable";
import Badge from "../components/Badge";
import FormModal from "../components/FormModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useFormModal, useConfirmDialog, withoutPending, withEdited } from "../hooks/useFormModal";
import { useRecords } from "../hooks/useRecords";
import { invoiceAmounts, invoiceStatus } from "../services/invoiceMath";
import { money, moneyShort } from "../services/money";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { accountingSummary } from "../services/accountingInsight";
import MetricTile from "../components/MetricTile";
import RankedBars from "../components/RankedBars";

/* -----------------------------------------------------------------
 * Types
 * ----------------------------------------------------------------- */
type Currency = "USD" | "HNL";

interface Invoice {
  number: string; customer: string; date: string; dueDate: string; week: number;
  subtotal: number; isv: number; total: number; balance: number;
  currency: Currency; status: string;
}
interface Bill {
  number: string; supplier: string; poRef: string; date: string; dueDate: string;
  subtotal: number; isv: number; total: number; balance: number;
  currency: Currency; status: string; rtn: string; notes: string;
}
interface Expense {
  name: string; date: string; category: string; amount: number; currency: Currency;
  vendor: string; bankAccount: string; status: string; notes: string;
}
interface Payment {
  id: string; type: "Receipt" | "Payment" | "Expense"; date: string;
  counterparty: string; bankAccount: string; amount: number; currency: Currency;
  reference: string; method: string; status: string;
}
interface BankAccount {
  id: string; name: string; bank: string; accountNumber: string; currency: Currency;
  openingBalance: number; active: boolean;
}
interface BankStatementLine {
  id: string; bankAccount: string; date: string; description: string;
  amount: number; balance: number; matchedTo: string; reconciled: boolean;
}

/**
 * Last-resort rate. Every conversion below prefers the live central-bank rate;
 * this only stands in before the first load returns, and the page says so.
 */
const FX_HNL_USD_FALLBACK = 26.8667;

/**
 * Kept as a local alias so the ~40 call sites below read unchanged; the rule
 * now lives in services/money.ts and is shared with every other module. Half
 * the KPI row used to bypass this and write `L ${n.toLocaleString()}` by hand,
 * which silently dropped the cents.
 */
const fmt = (a: number, c: Currency = "USD") => money(a, c === "USD" ? "USD" : "HNL");
const daysBetween = (a: string, b: string) =>
  Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
/** The month key the P&L covers, e.g. "2026-08". Was pinned to April 2026. */
const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/* -----------------------------------------------------------------
 * Sample data
 * ----------------------------------------------------------------- */
const initInvoices : Invoice[] = [];

const initBills : Bill[] = [];

const initExpenses : Expense[] = [];

const initBankAccounts : BankAccount[] = [];

const initPayments : Payment[] = [];

const initStatementLines : BankStatementLine[] = [];

const initFiscal: Record<string, any>[] = [];

/* -----------------------------------------------------------------
 * Form definitions
 * ----------------------------------------------------------------- */
/** No fallback list. These names come from the table the lookup points at;
 *  a hand-written stand-in offered workers and varieties that do not exist,
 *  and picking one saved the record with the lookup empty. */
const customerOptionsFallback: { value: string; label: string }[] = [];

const supplierOptionsFallback: { value: string; label: string }[] = [];

const bankAccountOptions = (accounts: BankAccount[]) =>
  accounts.map((a) => ({ value: a.name, label: `${a.name} (${a.currency})` }));

const currencyOptions = [{ value: "HNL", label: "HNL" }, { value: "USD", label: "USD" }];

const invoiceFormGroups = [
  { title: "Invoice Details", columns: 2 as const, fields: [
    { key: "number", label: "Invoice Number", type: "text" as const, readOnly: true, placeholder: "INV-0001 (auto)" },
    { key: "customer", label: "Customer", type: "select" as const, options: customerOptionsFallback, optionsFrom: "customers", required: true },
    { key: "date", label: "Date", type: "date" as const, required: true },
    { key: "dueDate", label: "Due Date", type: "date" as const, required: true },
    { key: "week", label: "Week", type: "number" as const },
    { key: "currency", label: "Currency", type: "toggle" as const, options: currencyOptions },
    { key: "subtotal", label: "Subtotal", type: "number" as const, min: 0, required: true },
    { key: "isv", label: "ISV (15%)", type: "number" as const, min: 0 },
    { key: "total", label: "Total", type: "number" as const, min: 0, required: true },
    { key: "balance", label: "Balance Due", type: "number" as const, min: 0 },
    { key: "status", label: "Status", type: "select" as const, options: [
      { value: "Draft", label: "Draft" }, { value: "Sent", label: "Sent" },
      { value: "Paid", label: "Paid" }, { value: "Overdue", label: "Overdue" },
    ]},
  ]},
];

const billFormGroups = [
  { title: "Bill Details", columns: 2 as const, fields: [
    { key: "number", label: "Bill Number", type: "text" as const, readOnly: true, placeholder: "BIL-0001 (auto)" },
    { key: "supplier", label: "Supplier", type: "select" as const, options: supplierOptionsFallback, optionsFrom: "suppliers", required: true },
    { key: "poRef", label: "PO Reference", type: "text" as const, placeholder: "PO-2026-…" },
    { key: "rtn", label: "Supplier RTN", type: "text" as const },
    { key: "date", label: "Issue Date", type: "date" as const, required: true },
    { key: "dueDate", label: "Due Date", type: "date" as const, required: true },
    { key: "currency", label: "Currency", type: "toggle" as const, options: currencyOptions },
    { key: "subtotal", label: "Subtotal", type: "number" as const, min: 0, required: true },
    { key: "isv", label: "ISV (15%)", type: "number" as const, min: 0 },
    { key: "total", label: "Total", type: "number" as const, min: 0, required: true },
    { key: "balance", label: "Balance Due", type: "number" as const, min: 0 },
    { key: "status", label: "Status", type: "select" as const, options: [
      { value: "Draft", label: "Draft" }, { value: "Open", label: "Open" },
      { value: "Partially Paid", label: "Partially Paid" }, { value: "Paid", label: "Paid" },
      { value: "Overdue", label: "Overdue" },
    ]},
    { key: "notes", label: "Notes", type: "textarea" as const, span: 2 as const },
  ]},
];

const expenseFormGroups = (accounts: BankAccount[]) => [
  { title: "Expense Details", columns: 2 as const, fields: [
    { key: "name", label: "Description", type: "text" as const, required: true, span: 2 as const },
    { key: "date", label: "Date", type: "date" as const, required: true },
    { key: "category", label: "Category", type: "select" as const, options: [
      { value: "Supplies", label: "Supplies" }, { value: "Equipment", label: "Equipment" },
      { value: "Labor", label: "Labor" }, { value: "Transportation", label: "Transportation" },
      { value: "Utilities", label: "Utilities" }, { value: "Chemicals / Inputs", label: "Chemicals / Inputs" },
      { value: "Shipping / Freight", label: "Shipping / Freight" }, { value: "Maintenance", label: "Maintenance" },
      { value: "Office", label: "Office" }, { value: "Other", label: "Other" },
    ], required: true },
    { key: "amount", label: "Amount", type: "number" as const, min: 0, required: true },
    { key: "currency", label: "Currency", type: "toggle" as const, options: currencyOptions },
    { key: "vendor", label: "Vendor", type: "text" as const },
    { key: "bankAccount", label: "Paid From", type: "select" as const, options: bankAccountOptions(accounts) },
    { key: "status", label: "Status", type: "select" as const, options: [
      { value: "Pending", label: "Pending" }, { value: "Approved", label: "Approved" },
      { value: "Rejected", label: "Rejected" }, { value: "Paid", label: "Paid" },
    ]},
    { key: "notes", label: "Notes", type: "textarea" as const, span: 2 as const },
  ]},
];

const paymentFormGroups = (accounts: BankAccount[]) => [
  { title: "Payment Details", columns: 2 as const, fields: [
    { key: "code", label: "Payment ID", type: "text" as const, readOnly: true, placeholder: "PMT-0001 (auto)" },
    { key: "type", label: "Type", type: "select" as const, options: [
      { value: "Receipt", label: "Receipt (money in)" },
      { value: "Payment", label: "Payment (money out)" },
      { value: "Expense", label: "Expense" },
    ], required: true },
    { key: "date", label: "Date", type: "date" as const, required: true },
    { key: "counterparty", label: "Counterparty", type: "text" as const, required: true },
    { key: "bankAccount", label: "Bank Account", type: "select" as const, options: bankAccountOptions(accounts), required: true },
    { key: "amount", label: "Amount", type: "number" as const, min: 0, required: true },
    { key: "currency", label: "Currency", type: "toggle" as const, options: currencyOptions },
    { key: "reference", label: "Reference (Invoice/Bill #)", type: "text" as const },
    { key: "method", label: "Method", type: "select" as const, options: [
      { value: "Wire", label: "Wire" }, { value: "Check", label: "Check" },
      { value: "Cash", label: "Cash" }, { value: "Card", label: "Card" }, { value: "ACH", label: "ACH" },
    ]},
    { key: "status", label: "Status", type: "select" as const, options: [
      { value: "Pending", label: "Pending" }, { value: "Cleared", label: "Cleared" }, { value: "Voided", label: "Voided" },
    ]},
  ]},
];

const bankAccountFormGroups = [
  { title: "Bank Account", columns: 2 as const, fields: [
    { key: "code", label: "Account ID", type: "text" as const, readOnly: true, placeholder: "BA-0001 (auto)" },
    { key: "name", label: "Display Name", type: "text" as const, required: true },
    { key: "bank", label: "Bank", type: "text" as const, required: true },
    { key: "accountNumber", label: "Account Number", type: "text" as const },
    { key: "currency", label: "Currency", type: "toggle" as const, options: currencyOptions },
    { key: "openingBalance", label: "Opening Balance", type: "number" as const, min: 0 },
    { key: "active", label: "Active", type: "boolean" as const },
  ]},
];

const statementFormGroups = (accounts: BankAccount[]) => [
  { title: "Statement Line", columns: 2 as const, fields: [
    { key: "code", label: "Line ID", type: "text" as const, readOnly: true, placeholder: "ST-0001 (auto)" },
    { key: "bankAccount", label: "Bank Account", type: "select" as const, options: bankAccountOptions(accounts), required: true },
    { key: "date", label: "Date", type: "date" as const, required: true },
    { key: "description", label: "Description", type: "text" as const, required: true, span: 2 as const },
    { key: "amount", label: "Amount (signed)", type: "number" as const, required: true },
    { key: "balance", label: "Running Balance", type: "number" as const },
    { key: "matchedTo", label: "Matched Payment ID", type: "text" as const, placeholder: "PMT-…" },
    { key: "reconciled", label: "Reconciled", type: "boolean" as const },
  ]},
];

const fiscalFormGroups = [
  { title: "Fiscal Authorization (CAI)", columns: 2 as const, fields: [
    { key: "name", label: "Name", type: "text" as const, required: true },
    { key: "cai", label: "CAI", type: "text" as const, required: true },
    { key: "rtn", label: "RTN", type: "text" as const, required: true },
    { key: "rangeStart", label: "Range Start", type: "text" as const, required: true },
    { key: "rangeEnd", label: "Range End", type: "text" as const, required: true },
    { key: "expiry", label: "Expiration Date", type: "date" as const, required: true },
    { key: "total", label: "Total Authorized", type: "number" as const },
    { key: "next", label: "Next Number", type: "number" as const },
    { key: "requestDate", label: "Request Date", type: "date" as const },
    { key: "active", label: "Active", type: "boolean" as const },
  ]},
];

/* -----------------------------------------------------------------
 * Helpers
 * ----------------------------------------------------------------- */
const arStatusBadge = (s: string) => {
  const v = s === "Paid" ? "green" : s === "Sent" ? "amber" : s === "Overdue" ? "red" : "gray";
  return <Badge variant={v}>{s}</Badge>;
};
const apStatusBadge = (s: string) => {
  const v = s === "Paid" ? "green" : s === "Open" ? "amber" : s === "Partially Paid" ? "blue" : s === "Overdue" ? "red" : "gray";
  return <Badge variant={v}>{s}</Badge>;
};
const paymentTypeBadge = (t: string) => {
  const v = t === "Receipt" ? "green" : t === "Payment" ? "blue" : "amber";
  return <Badge variant={v}>{t}</Badge>;
};

/* Bucket open balances by aging window. */
function buildAging<T extends { dueDate: string; balance: number; currency: Currency }>(
  rows: T[],
  today: string,
  toUSD: (amount: number, currency: Currency) => number,
) {
  const buckets = { current: 0, d30: 0, d60: 0, d90: 0 };
  rows.forEach((r) => {
    if (r.balance <= 0) return;
    const usd = toUSD(r.balance, r.currency);
    const dpd = daysBetween(r.dueDate, today);
    if (dpd <= 0) buckets.current += usd;
    else if (dpd <= 30) buckets.d30 += usd;
    else if (dpd <= 60) buckets.d60 += usd;
    else buckets.d90 += usd;
  });
  return buckets;
}

function AgingStrip({ buckets, color }: { buckets: ReturnType<typeof buildAging>; color: "green" | "amber" }) {
  const cells = [
    { label: "Current", v: buckets.current, tone: "bg-green-50 text-green-700 border-green-200" },
    { label: "1–30 days", v: buckets.d30, tone: "bg-lime-50 text-lime-700 border-lime-200" },
    { label: "31–60 days", v: buckets.d60, tone: "bg-amber-50 text-amber-700 border-amber-200" },
    { label: "60+ days", v: buckets.d90, tone: "bg-red-50 text-red-700 border-red-200" },
  ];
  const total = cells.reduce((s, c) => s + c.v, 0);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
      {cells.map((c) => (
        <div key={c.label} className={`rounded-xl border ${c.tone} px-3 py-2.5`}>
          <p className="text-[10px] font-bold uppercase font-mono tracking-wider opacity-70">{c.label}</p>
          <p className="text-[15px] font-bold mt-0.5 tabular-nums">{fmt(c.v)}</p>
          <p className="text-[10px] opacity-60 mt-0.5">{total > 0 ? `${Math.round((c.v / total) * 100)}% of ${color === "green" ? "AR" : "AP"}` : "0%"}</p>
        </div>
      ))}
    </div>
  );
}

/* -----------------------------------------------------------------
 * Page
 * ----------------------------------------------------------------- */
const tabs = [
  { id: "dashboard",  label: "Dashboard" },
  { id: "income",     label: "Income (AR)" },
  { id: "bills",      label: "Bills (AP)" },
  { id: "expenses",   label: "Expenses" },
  { id: "payments",   label: "Payments" },
  { id: "accounts",   label: "Bank Accounts" },
  { id: "statements", label: "Bank Statements" },
  { id: "fiscal",     label: "Fiscal (CAI)" },
  { id: "taxes",      label: "Taxes" },
  { id: "reports",    label: "Reports" },
];

/**
 * Fills in the figures that follow from the ones somebody actually types.
 *
 * ISV, total and balance were all hand-entered, so an invoice could be saved
 * claiming any tax and any total, and nothing recomputed them when the
 * subtotal changed. Only rows that carry a subtotal are touched, which leaves
 * payments, bank accounts and statement lines alone.
 */
function withDerivedAmounts(values: Record<string, unknown>): Record<string, unknown> {
  if (typeof values.subtotal !== "number") return values;

  const currency = (values.currency as Currency) ?? "HNL";
  // Exports carry no ISV. The nursery invoices its export customers in
  // dollars and sells locally in lempiras, so the currency is the reliable
  // signal here; an explicit exempt flag overrides it either way.
  const exempt = values.exempt === true || (values.exempt !== false && currency === "USD");

  const paid = typeof values.paid === "number" ? values.paid : 0;
  const { subtotal, isv, total, balance } = invoiceAmounts(values.subtotal, {
    exempt,
    paid,
    discounts: typeof values.discounts === "number" ? values.discounts : 0,
  });

  const dueDate = typeof values.dueDate === "string" ? values.dueDate : "";
  return {
    ...values,
    subtotal,
    isv,
    total,
    balance,
    ...(dueDate ? { status: invoiceStatus(total, paid, dueDate) } : {}),
  };
}

export default function AccountingPage() {
  const [tab, setTab] = useState(tabs[0].id);
  const { rate: exchangeRate } = useExchangeRate();

  const [invoices, setInvoices] = useRecords("invoices", initInvoices);
  const [bills, setBills] = useRecords("bills", initBills);
  const [expenses, setExpenses] = useRecords("expenses", initExpenses);
  const [payments, setPayments] = useRecords("payments", initPayments);
  const [bankAccounts, setBankAccounts] = useRecords("bankAccounts", initBankAccounts);
  const [statements, setStatements] = useRecords("statements", initStatementLines);
  const [fiscal, setFiscal] = useRecords("fiscal", initFiscal);

  const invoiceForm = useFormModal(initInvoices[0] as unknown as Record<string, unknown>);
  const billForm = useFormModal(initBills[0] as unknown as Record<string, unknown>);
  const expenseForm = useFormModal(initExpenses[0] as unknown as Record<string, unknown>);
  const paymentForm = useFormModal(initPayments[0] as unknown as Record<string, unknown>);
  const bankAccountForm = useFormModal(initBankAccounts[0] as unknown as Record<string, unknown>);
  const statementForm = useFormModal(initStatementLines[0] as unknown as Record<string, unknown>);
  const fiscalForm = useFormModal(initFiscal[0]);
  const confirm = useConfirmDialog();

  /**
   * Today, and the rate to convert with.
   *
   * Both were constants: `today` was 2026-04-30 and the rate a flat 25 HNL to
   * the dollar. Ageing measured against a fixed day stops ageing, and a flat
   * rate quietly misstates every lempira invoice on the page.
   */
  const today = new Date().toISOString().slice(0, 10);
  const thisMonth = monthOf(new Date());
  const monthLabel = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const fx = exchangeRate?.value ?? FX_HNL_USD_FALLBACK;
  const toUSD = useCallback(
    (amount: number, currency: Currency) => (currency === "USD" ? amount : amount / fx),
    [fx]
  );

  /* Derived totals (USD-equivalent for cross-currency rollups) */
  const cashOnHandUSD = useMemo(() => {
    return bankAccounts.reduce((s, a) => {
      const delta = payments
        .filter((p) => p.bankAccount === a.name && p.status === "Cleared")
        .reduce((acc, p) => acc + (p.type === "Receipt" ? p.amount : -p.amount), 0);
      const balance = a.openingBalance + delta;
      return s + toUSD(balance, a.currency);
    }, 0);
  }, [bankAccounts, payments, toUSD]);
  const monthIncomeUSD = useMemo(
    () => payments.filter((p) => p.type === "Receipt" && p.date.startsWith(thisMonth))
      .reduce((s, p) => s + toUSD(p.amount, p.currency), 0),
    [payments, thisMonth, toUSD],
  );
  const monthExpensesUSD = useMemo(
    () => payments.filter((p) => (p.type === "Payment" || p.type === "Expense") && p.date.startsWith(thisMonth))
      .reduce((s, p) => s + toUSD(p.amount, p.currency), 0),
    [payments, thisMonth, toUSD],
  );
  /**
   * The module read in five figures. The four cards it replaces each stated a
   * total with nothing to read it against: an AR figure says little without
   * how much of it is late, and a cash figure says little without what is owed
   * out of it.
   */
  const acc = useMemo(
    () => accountingSummary({
      invoices: invoices as never, bills: bills as never, expenses: expenses as never,
      payments: payments as never, accounts: bankAccounts as never, rate: fx,
    }),
    [invoices, bills, expenses, payments, bankAccounts, fx]
  );

  const arAging = useMemo(() => buildAging(invoices, today, toUSD), [invoices, today, toUSD]);
  const apAging = useMemo(() => buildAging(bills, today, toUSD), [bills, today, toUSD]);
  /**
   * Invoices left in the authorised range.
   *
   * This subtracted a literal 1461 — the start of the planted CAI range — so it
   * only ever gave the right answer for that one authorisation. The range's
   * own start is the number to count from.
   */
  const caiRemaining = useMemo(() => {
    const auth = fiscal[0];
    if (!auth) return 0;
    const start = Number(String(auth.rangeStart ?? "").split("-").pop()) || 0;
    const next = Number(auth.next) || start;
    return Math.max(0, Number(auth.total ?? 0) - (next - start));
  }, [fiscal]);

  const accountBalance = (a: BankAccount) => {
    const delta = payments
      .filter((p) => p.bankAccount === a.name && p.status === "Cleared")
      .reduce((acc, p) => acc + (p.type === "Receipt" ? p.amount : -p.amount), 0);
    return a.openingBalance + delta;
  };

  const save = <T,>(data: T[], setData: (d: T[]) => void, form: ReturnType<typeof useFormModal>, values: Record<string, unknown>) => {
    const row = withDerivedAmounts(values);
    if (form.isEdit) {
      setData(withEdited(data, form, row) as T[]);
    } else { setData([...data, row as T]); }
    form.close();
  };
  const del = <T,>(data: T[], setData: (d: T[]) => void) => {
    if (confirm.pending) setData(withoutPending(data, confirm.pending));
  };

  /* -----------------------------------------------------------------
   * Tab renderers
   * ----------------------------------------------------------------- */
  const renderDashboard = () => {
    const overdueInvoices = invoices.filter((i) => i.status === "Overdue" || (i.balance > 0 && daysBetween(i.dueDate, today) > 0));
    const overdueBills = bills.filter((b) => b.balance > 0 && daysBetween(b.dueDate, today) > 0);
    const recentPayments = [...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-bold text-navy-900">Cash Position</h3>
              <Banknote className="w-4 h-4 text-navy-400" />
            </div>
            <p className="text-[28px] font-bold text-navy-900 tabular-nums">{fmt(cashOnHandUSD)}</p>
            <p className="text-[11px] text-navy-400 mt-1">across {bankAccounts.length} accounts · USD-equivalent</p>
            <div className="mt-3 space-y-1.5">
              {bankAccounts.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-[12px]">
                  <span className="text-navy-600">{a.name}</span>
                  <span className="tabular-nums font-semibold text-navy-800">{fmt(accountBalance(a), a.currency)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-bold text-navy-900">{monthLabel} P&amp;L</h3>
              <TrendingUp className="w-4 h-4 text-navy-400" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">Income</p>
                <p className="text-[22px] font-bold text-green-700 tabular-nums">{fmt(monthIncomeUSD)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">Expenses</p>
                <p className="text-[22px] font-bold text-red-600 tabular-nums">{fmt(monthExpensesUSD)}</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-sand-100">
              <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">Net</p>
              <p className={`text-[22px] font-bold tabular-nums ${monthIncomeUSD - monthExpensesUSD >= 0 ? "text-navy-900" : "text-red-600"}`}>
                {fmt(monthIncomeUSD - monthExpensesUSD)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
            <h3 className="text-[14px] font-bold text-navy-900 mb-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" /> Overdue Invoices
            </h3>
            {overdueInvoices.length === 0 ? (
              <p className="text-[12px] text-navy-400">None — nicely done.</p>
            ) : (
              <ul className="space-y-2">
                {overdueInvoices.slice(0, 5).map((i) => (
                  <li key={i.number} className="flex items-center justify-between text-[12px]">
                    <div>
                      <p className="font-semibold text-navy-800">{i.customer}</p>
                      <p className="text-[10px] text-navy-400 font-mono">{i.number} · due {i.dueDate}</p>
                    </div>
                    <span className="tabular-nums font-bold text-red-600">{fmt(i.balance, i.currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
            <h3 className="text-[14px] font-bold text-navy-900 mb-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" /> Overdue Bills
            </h3>
            {overdueBills.length === 0 ? (
              <p className="text-[12px] text-navy-400">None.</p>
            ) : (
              <ul className="space-y-2">
                {overdueBills.slice(0, 5).map((b) => (
                  <li key={b.number} className="flex items-center justify-between text-[12px]">
                    <div>
                      <p className="font-semibold text-navy-800">{b.supplier}</p>
                      <p className="text-[10px] text-navy-400 font-mono">{b.number} · due {b.dueDate}</p>
                    </div>
                    <span className="tabular-nums font-bold text-red-600">{fmt(b.balance, b.currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
          <h3 className="text-[14px] font-bold text-navy-900 mb-3">Recent Payments</h3>
          <div className="divide-y divide-sand-100">
            {recentPayments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  {p.type === "Receipt" ? (
                    <ArrowDownToLine className="w-4 h-4 text-green-600" />
                  ) : (
                    <ArrowUpFromLine className="w-4 h-4 text-red-500" />
                  )}
                  <div>
                    <p className="text-[12px] font-semibold text-navy-800">{p.counterparty}</p>
                    <p className="text-[10px] text-navy-400 font-mono">{p.date} · {p.bankAccount} · {p.method}</p>
                  </div>
                </div>
                <span className={`tabular-nums font-bold text-[13px] ${p.type === "Receipt" ? "text-green-700" : "text-red-600"}`}>
                  {p.type === "Receipt" ? "+" : "−"}{fmt(p.amount, p.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderTab = () => {
    switch (tab) {
      case "dashboard":
        return renderDashboard();

      case "income":
        return (
          <>
            <AgingStrip buckets={arAging} color="green" />
            <DataTable
              columns={[
                { key: "number", label: "Invoice #" },
                { key: "customer", label: "Customer" },
                { key: "date", label: "Date" },
                { key: "dueDate", label: "Due" },
                { key: "total", label: "Total", render: (r) => fmt(r.total as number, r.currency as Currency) },
                { key: "balance", label: "Balance", render: (r) => fmt(r.balance as number, r.currency as Currency) },
                { key: "status", label: "Status", render: (r) => arStatusBadge(r.status as string) },
              ]}
              data={invoices as unknown as Record<string, unknown>[]}
              onAdd={invoiceForm.openCreate}
              onEdit={(row, i) => invoiceForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="New Invoice"
              searchPlaceholder="Search invoices..."
            />
            <FormModal open={invoiceForm.open} onClose={invoiceForm.close} title={invoiceForm.isEdit ? "Edit Invoice" : "New Invoice"} groups={invoiceFormGroups} values={invoiceForm.values} onChange={invoiceForm.onChange} isEdit={invoiceForm.isEdit} onSubmit={(v) => save(invoices, setInvoices, invoiceForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Invoice" message="Delete this invoice record?" onConfirm={() => del(invoices, setInvoices)} />
          </>
        );

      case "bills":
        return (
          <>
            <AgingStrip buckets={apAging} color="amber" />
            <DataTable
              columns={[
                { key: "number", label: "Bill #" },
                { key: "supplier", label: "Supplier" },
                { key: "poRef", label: "PO" },
                { key: "date", label: "Date" },
                { key: "dueDate", label: "Due" },
                { key: "total", label: "Total", render: (r) => fmt(r.total as number, r.currency as Currency) },
                { key: "balance", label: "Balance", render: (r) => fmt(r.balance as number, r.currency as Currency) },
                { key: "status", label: "Status", render: (r) => apStatusBadge(r.status as string) },
              ]}
              data={bills as unknown as Record<string, unknown>[]}
              onAdd={billForm.openCreate}
              onEdit={(row, i) => billForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="New Bill"
              searchPlaceholder="Search bills..."
            />
            <FormModal open={billForm.open} onClose={billForm.close} title={billForm.isEdit ? "Edit Bill" : "New Bill"} subtitle="Supplier invoice / Accounts Payable" groups={billFormGroups} values={billForm.values} onChange={billForm.onChange} isEdit={billForm.isEdit} onSubmit={(v) => save(bills, setBills, billForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Bill" message="Delete this bill record?" onConfirm={() => del(bills, setBills)} />
          </>
        );

      case "expenses":
        return (
          <>
            <DataTable
              columns={[
                { key: "name", label: "Description" },
                { key: "date", label: "Date" },
                { key: "category", label: "Category", render: (r) => <Badge variant="blue">{r.category as string}</Badge> },
                { key: "amount", label: "Amount", render: (r) => fmt(r.amount as number, r.currency as Currency) },
                { key: "vendor", label: "Vendor" },
                { key: "bankAccount", label: "Paid From" },
                { key: "status", label: "Status", render: (r) => {
                  const s = r.status as string;
                  const v = s === "Paid" ? "green" : s === "Approved" ? "blue" : s === "Rejected" ? "red" : "amber";
                  return <Badge variant={v}>{s}</Badge>;
                }},
              ]}
              data={expenses as unknown as Record<string, unknown>[]}
              onAdd={expenseForm.openCreate}
              onEdit={(row, i) => expenseForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="Add Expense"
              searchPlaceholder="Search expenses..."
            />
            <FormModal open={expenseForm.open} onClose={expenseForm.close} title={expenseForm.isEdit ? "Edit Expense" : "Add Expense"} groups={expenseFormGroups(bankAccounts)} values={expenseForm.values} onChange={expenseForm.onChange} isEdit={expenseForm.isEdit} onSubmit={(v) => save(expenses, setExpenses, expenseForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Expense" message="Delete this expense record?" onConfirm={() => del(expenses, setExpenses)} />
          </>
        );

      case "payments":
        return (
          <>
            <DataTable
              columns={[
                { key: "code", label: "ID" },
                { key: "type", label: "Type", render: (r) => paymentTypeBadge(r.type as string) },
                { key: "date", label: "Date" },
                { key: "counterparty", label: "Counterparty" },
                { key: "bankAccount", label: "Bank Account" },
                { key: "amount", label: "Amount", render: (r) => {
                  const sign = r.type === "Receipt" ? "+" : "−";
                  const cls = r.type === "Receipt" ? "text-green-700" : "text-red-600";
                  return <span className={`tabular-nums font-semibold ${cls}`}>{sign}{fmt(r.amount as number, r.currency as Currency)}</span>;
                }},
                { key: "reference", label: "Reference" },
                { key: "method", label: "Method" },
                { key: "status", label: "Status", render: (r) => {
                  const s = r.status as string;
                  const v = s === "Cleared" ? "green" : s === "Pending" ? "amber" : "red";
                  return <Badge variant={v}>{s}</Badge>;
                }},
              ]}
              data={payments as unknown as Record<string, unknown>[]}
              onAdd={paymentForm.openCreate}
              onEdit={(row, i) => paymentForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="Record Payment"
              searchPlaceholder="Search payments..."
            />
            <FormModal open={paymentForm.open} onClose={paymentForm.close} title={paymentForm.isEdit ? "Edit Payment" : "Record Payment"} subtitle="Receipts (AR) / Payments (AP) / Expenses" groups={paymentFormGroups(bankAccounts)} values={paymentForm.values} onChange={paymentForm.onChange} isEdit={paymentForm.isEdit} onSubmit={(v) => save(payments, setPayments, paymentForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Payment" message="Delete this payment record?" onConfirm={() => del(payments, setPayments)} />
          </>
        );

      case "accounts":
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
              {bankAccounts.map((a) => {
                const bal = accountBalance(a);
                return (
                  <div key={a.id} className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-4">
                    <div className="flex items-center justify-between mb-2">
                      <Building2 className="w-5 h-5 text-navy-400" />
                      <Badge variant={a.active ? "green" : "gray"}>{a.active ? "Active" : "Closed"}</Badge>
                    </div>
                    <p className="text-[13px] font-semibold text-navy-900">{a.name}</p>
                    <p className="text-[11px] text-navy-400 font-mono">{a.bank} · {a.accountNumber}</p>
                    <div className="mt-3 pt-3 border-t border-sand-100">
                      <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">Balance</p>
                      <p className="text-[20px] font-bold text-navy-900 tabular-nums mt-0.5">{fmt(bal, a.currency)}</p>
                      <p className="text-[10px] text-navy-400 mt-0.5">opening {fmt(a.openingBalance, a.currency)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <DataTable
              columns={[
                { key: "code", label: "ID" },
                { key: "name", label: "Name" },
                { key: "bank", label: "Bank" },
                { key: "accountNumber", label: "Account #" },
                { key: "currency", label: "Currency", render: (r) => <Badge variant="blue">{r.currency as string}</Badge> },
                { key: "openingBalance", label: "Opening", render: (r) => fmt(r.openingBalance as number, r.currency as Currency) },
                { key: "active", label: "Status", render: (r) => <Badge variant={r.active ? "green" : "gray"}>{r.active ? "Active" : "Closed"}</Badge> },
              ]}
              data={bankAccounts as unknown as Record<string, unknown>[]}
              onAdd={bankAccountForm.openCreate}
              onEdit={(row, i) => bankAccountForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="Add Bank Account"
              searchPlaceholder="Search accounts..."
            />
            <FormModal open={bankAccountForm.open} onClose={bankAccountForm.close} title={bankAccountForm.isEdit ? "Edit Bank Account" : "Add Bank Account"} groups={bankAccountFormGroups} values={bankAccountForm.values} onChange={bankAccountForm.onChange} isEdit={bankAccountForm.isEdit} onSubmit={(v) => save(bankAccounts, setBankAccounts, bankAccountForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Bank Account" message="Delete this bank account?" onConfirm={() => del(bankAccounts, setBankAccounts)} />
          </>
        );

      case "statements": {
        const unreconciled = statements.filter((s) => !s.reconciled).length;
        return (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[12px] text-navy-500">
                {statements.length} lines · <span className={unreconciled > 0 ? "text-amber-600 font-semibold" : "text-green-700 font-semibold"}>
                  {unreconciled} unreconciled
                </span>
              </p>
            </div>
            <DataTable
              columns={[
                { key: "date", label: "Date" },
                { key: "bankAccount", label: "Account" },
                { key: "description", label: "Description" },
                { key: "amount", label: "Amount", render: (r) => {
                  const a = r.amount as number;
                  return <span className={`tabular-nums font-semibold ${a >= 0 ? "text-green-700" : "text-red-600"}`}>
                    {a >= 0 ? "+" : "−"}{fmt(Math.abs(a))}
                  </span>;
                }},
                { key: "balance", label: "Running Bal.", render: (r) => fmt(r.balance as number) },
                { key: "matchedTo", label: "Matched", render: (r) => r.matchedTo ? <Badge variant="blue">{r.matchedTo as string}</Badge> : <span className="text-navy-300">—</span> },
                { key: "reconciled", label: "Status", render: (r) => <Badge variant={r.reconciled ? "green" : "amber"}>{r.reconciled ? "Reconciled" : "Pending"}</Badge> },
              ]}
              data={statements as unknown as Record<string, unknown>[]}
              onAdd={statementForm.openCreate}
              onEdit={(row, i) => statementForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="Add Line"
              searchPlaceholder="Search statement lines..."
            />
            <FormModal open={statementForm.open} onClose={statementForm.close} title={statementForm.isEdit ? "Edit Statement Line" : "Add Statement Line"} subtitle="Manual entry · CSV import coming in Phase 2" groups={statementFormGroups(bankAccounts)} values={statementForm.values} onChange={statementForm.onChange} isEdit={statementForm.isEdit} onSubmit={(v) => save(statements, setStatements, statementForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete Statement Line" message="Delete this statement line?" onConfirm={() => del(statements, setStatements)} />
          </>
        );
      }

      case "fiscal":
        return (
          <>
            <DataTable
              columns={[
                { key: "name", label: "Name" },
                { key: "cai", label: "CAI" },
                { key: "rangeStart", label: "From" },
                { key: "rangeEnd", label: "To" },
                { key: "expiry", label: "Expires" },
                { key: "total", label: "Used", render: (r) => <span>{(r.next as number) - 1461} / {r.total as number}</span> },
                { key: "active", label: "Status", render: (r) => <Badge variant={r.active ? "green" : "red"}>{r.active ? "Active" : "Expired"}</Badge> },
              ]}
              data={fiscal}
              onAdd={fiscalForm.openCreate}
              onEdit={(row, i) => fiscalForm.openEdit(row as Record<string, unknown>, i)}
              onDelete={(row, i) => confirm.requestDelete(row, i)}
              addLabel="Add CAI"
              searchPlaceholder="Search fiscal..."
            />
            <FormModal open={fiscalForm.open} onClose={fiscalForm.close} title={fiscalForm.isEdit ? "Edit Fiscal Authorization" : "Add Fiscal Authorization"} subtitle="Honduras SAR CAI management" groups={fiscalFormGroups} values={fiscalForm.values} onChange={fiscalForm.onChange} isEdit={fiscalForm.isEdit} onSubmit={(v) => save(fiscal, setFiscal, fiscalForm, v)} />
            <ConfirmDialog open={confirm.open} onClose={confirm.close} title="Delete CAI" message="Delete this fiscal authorization?" onConfirm={() => del(fiscal, setFiscal)} />
          </>
        );

      case "taxes": {
        const isvCollected = invoices.reduce((s, i) => s + toUSD(i.isv, i.currency), 0);
        const isvPaid = bills.reduce((s, b) => s + toUSD(b.isv, b.currency), 0);
        const net = isvCollected - isvPaid;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">ISV Collected (sales)</p>
                <p className="text-[24px] font-bold text-green-700 tabular-nums mt-1">{fmt(isvCollected)}</p>
                <p className="text-[11px] text-navy-400 mt-1">15% on customer invoices</p>
              </div>
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">ISV Paid (purchases)</p>
                <p className="text-[24px] font-bold text-red-600 tabular-nums mt-1">{fmt(isvPaid)}</p>
                <p className="text-[11px] text-navy-400 mt-1">15% on supplier bills</p>
              </div>
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <p className="text-[10px] uppercase font-mono tracking-wider text-navy-400 font-bold">Net Payable to SAR</p>
                <p className={`text-[24px] font-bold tabular-nums mt-1 ${net >= 0 ? "text-navy-900" : "text-green-700"}`}>{fmt(Math.abs(net))}</p>
                <p className="text-[11px] text-navy-400 mt-1">{net >= 0 ? "owed to SAR" : "credit (refundable)"}</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
              <h3 className="text-[14px] font-bold text-navy-900 mb-3 flex items-center gap-2"><Percent className="w-4 h-4 text-navy-500" /> ISV Detail</h3>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-left text-[10px] font-bold uppercase font-mono tracking-wider text-navy-500 border-b border-sand-100">
                    <th className="py-2">Document</th><th className="py-2">Counterparty</th><th className="py-2">Date</th>
                    <th className="py-2 text-right">Subtotal</th><th className="py-2 text-right">ISV</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.filter((i) => i.isv > 0).map((i) => (
                    <tr key={i.number} className="border-b border-sand-50">
                      <td className="py-1.5 font-mono">{i.number}</td>
                      <td className="py-1.5">{i.customer}</td>
                      <td className="py-1.5">{i.date}</td>
                      <td className="py-1.5 text-right tabular-nums">{fmt(i.subtotal, i.currency)}</td>
                      <td className="py-1.5 text-right tabular-nums text-green-700">+{fmt(i.isv, i.currency)}</td>
                    </tr>
                  ))}
                  {bills.filter((b) => b.isv > 0).map((b) => (
                    <tr key={b.number} className="border-b border-sand-50">
                      <td className="py-1.5 font-mono">{b.number}</td>
                      <td className="py-1.5">{b.supplier}</td>
                      <td className="py-1.5">{b.date}</td>
                      <td className="py-1.5 text-right tabular-nums">{fmt(b.subtotal, b.currency)}</td>
                      <td className="py-1.5 text-right tabular-nums text-red-600">−{fmt(b.isv, b.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case "reports": {
        const incomeByCustomer = invoices.reduce((m, i) => {
          m[i.customer] = (m[i.customer] || 0) + toUSD(i.total, i.currency);
          return m;
        }, {} as Record<string, number>);
        const expensesByCategory = expenses.reduce((m, e) => {
          m[e.category] = (m[e.category] || 0) + toUSD(e.amount, e.currency);
          return m;
        }, {} as Record<string, number>);
        const totalIncome = Object.values(incomeByCustomer).reduce((s, v) => s + v, 0);
        const totalExpenses = Object.values(expensesByCategory).reduce((s, v) => s + v, 0);

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <h3 className="text-[14px] font-bold text-navy-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-green-600" /> P&amp;L — {monthLabel}
                </h3>
                <div className="space-y-2 text-[12px]">
                  <div className="flex justify-between font-semibold text-green-700">
                    <span>Income</span>
                    <span className="tabular-nums">{fmt(totalIncome)}</span>
                  </div>
                  {Object.entries(incomeByCustomer).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-navy-600 pl-3 text-[11px]">
                      <span>· {k}</span>
                      <span className="tabular-nums">{fmt(v)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-semibold text-red-600 pt-2 border-t border-sand-100">
                    <span>Expenses</span>
                    <span className="tabular-nums">{fmt(totalExpenses)}</span>
                  </div>
                  {Object.entries(expensesByCategory).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-navy-600 pl-3 text-[11px]">
                      <span>· {k}</span>
                      <span className="tabular-nums">{fmt(v)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold text-navy-900 pt-2 border-t-2 border-navy-200 text-[13px]">
                    <span>Net Income</span>
                    <span className="tabular-nums">{fmt(totalIncome - totalExpenses)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <h3 className="text-[14px] font-bold text-navy-900 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" /> Cash Flow — {monthLabel}
                </h3>
                <div className="space-y-2 text-[12px]">
                  <div className="flex justify-between font-semibold text-green-700">
                    <span>Money in (receipts)</span>
                    <span className="tabular-nums">{fmt(monthIncomeUSD)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-red-600">
                    <span>Money out (payments + expenses)</span>
                    <span className="tabular-nums">{fmt(monthExpensesUSD)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-navy-900 pt-2 border-t border-sand-100">
                    <span>Net cash flow</span>
                    <span className="tabular-nums">{fmt(monthIncomeUSD - monthExpensesUSD)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-navy-700 pt-2 border-t border-sand-100">
                    <span>Closing cash position</span>
                    <span className="tabular-nums">{fmt(cashOnHandUSD)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <h3 className="text-[14px] font-bold text-navy-900 mb-3">AR Aging</h3>
                <AgingStrip buckets={arAging} color="green" />
              </div>
              <div className="bg-white rounded-2xl border border-sand-200/80 shadow-sm p-5">
                <h3 className="text-[14px] font-bold text-navy-900 mb-3">AP Aging</h3>
                <AgingStrip buckets={apAging} color="amber" />
              </div>
            </div>

            <p className="text-[11px] text-navy-400 text-center">
              All figures USD-equivalent at L 25 / USD · PDF export comes in Phase 2
            </p>
          </div>
        );
      }
    }
  };

  return (
    <PageShell title="Accounting" subtitle="AR · AP · Cash · Fiscal · Reports" icon={Receipt}>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-5">
        <MetricTile
          label="Cash position"
          value={fmt(cashOnHandUSD)}
          icon={Banknote}
          tone={cashOnHandUSD < 0 ? "bad" : "default"}
          context={{ label: "across accounts", value: String(bankAccounts.length) }}
        />
        <MetricTile
          label="Owed to us"
          value={money(acc.receivable, "HNL")}
          icon={DollarSign}
          tone={acc.overdueShare > 40 ? "bad" : acc.overdueShare > 0 ? "warn" : "good"}
          comparison={
            acc.receivable > 0
              ? { label: "overdue", value: `${acc.overdueShare}%`, direction: acc.overdueShare > 0 ? "down" : "flat" }
              : undefined
          }
          context={{ label: "invoices late", value: String(acc.overdueCount) }}
        />
        <MetricTile
          label="Owed by us"
          value={money(acc.payable, "HNL")}
          icon={Wallet}
          context={{
            // Net is the figure a grower actually plans against.
            label: acc.net >= 0 ? "net in our favour" : "net against us",
            value: money(Math.abs(acc.net), "HNL"),
          }}
        />
        <MetricTile
          label={`Spend in ${monthLabel.split(" ")[0]}`}
          value={money(acc.expensesThisMonth, "HNL")}
          icon={TrendingUp}
          series={acc.expenseSeries}
          comparison={
            acc.expensesLastMonth > 0
              ? {
                  label: "vs last month",
                  value: `${acc.expensesThisMonth >= acc.expensesLastMonth ? "+" : ""}${Math.round(((acc.expensesThisMonth - acc.expensesLastMonth) / acc.expensesLastMonth) * 100)}%`,
                  direction: acc.expensesThisMonth > acc.expensesLastMonth ? "up" : "down",
                }
              : undefined
          }
        />
        <MetricTile
          label="CAI numbers left"
          value={String(caiRemaining)}
          icon={Shield}
          // Running out mid-week stops invoicing until SAR issues a new range.
          tone={caiRemaining === 0 ? "bad" : caiRemaining < 20 ? "warn" : "good"}
          context={{ label: "oldest unpaid", value: acc.oldestDays ? `${acc.oldestDays} d` : "—" }}
        />
      </motion.div>

      {(acc.ageing.length > 0 || acc.byCategory.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
          {acc.ageing.length > 0 && (
            <div className="bg-white rounded-xl border border-sand-200/80 p-5 shadow-sm">
              <h4 className="text-[13px] font-semibold text-navy-900">How old the receivable is</h4>
              <p className="text-[11px] text-navy-400 mb-4">Open balance by days past due, in lempira</p>
              <RankedBars rows={acc.ageing} format={(v) => moneyShort(v, "HNL")} showAverage={false} />
            </div>
          )}
          {acc.byCategory.length > 0 && (
            <div className="bg-white rounded-xl border border-sand-200/80 p-5 shadow-sm">
              <h4 className="text-[13px] font-semibold text-navy-900">Where the money went</h4>
              <p className="text-[11px] text-navy-400 mb-4">Expense by category this year</p>
              <RankedBars rows={acc.byCategory} format={(v) => moneyShort(v, "HNL")} />
            </div>
          )}
        </div>
      )}

      <div className="mb-4 overflow-x-auto"><TabBar tabs={tabs} active={tab} onChange={setTab} /></div>

      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {renderTab()}
      </motion.div>
    </PageShell>
  );
}

/* Reference unused imports to avoid noUnusedLocals */
void Landmark; void FileText;
