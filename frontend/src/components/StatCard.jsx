const tones = {
  indigo: 'bg-indigo-50 text-indigo-600',
  amber: 'bg-amber-50 text-amber-600',
  sky: 'bg-sky-50 text-sky-600',
  emerald: 'bg-emerald-50 text-emerald-600',
};

export default function StatCard({ label, value, tone = 'indigo', icon, loading }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {loading ? (
          <div className="mt-1 h-8 w-12 animate-pulse rounded bg-slate-200" />
        ) : (
          <p className="text-3xl font-semibold tabular-nums text-slate-900">{value}</p>
        )}
      </div>
    </div>
  );
}
