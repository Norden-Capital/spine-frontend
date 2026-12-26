/** Desktop only: the column names over rows made with <ListItem columns>. Put both in a .dk-table box. */
export function TableHead({ by }: { by?: boolean }) {
  return (
    <div aria-hidden className="dk-row-head dk-row hidden">
      <span />
      <span>Expense</span>
      <span className="dk-cell-category hidden">Category</span>
      <span className="dk-cell-date hidden">Date</span>
      {by ? <span className="dk-cell-by hidden">Added by</span> : null}
      <span className="dk-head-amount text-right">Amount</span>
    </div>
  );
}
