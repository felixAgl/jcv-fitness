export function UsdPrice({ amount }: { amount: string }) {
  return (
    <div className="mt-3 flex justify-center">
      <p className="inline-flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-1.5 text-primary">
        <span className="text-2xl font-bold tabular-nums">≈ {amount}</span>
        <span className="text-xs font-bold tracking-widest">USD</span>
      </p>
    </div>
  );
}
