export function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
