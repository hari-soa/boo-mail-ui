export const Spinner = () => (
  <span
    role="progressbar"
    aria-label="Loading"
    className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-white"
  />
);

export const MessageSkeleton = () => (
  <ul aria-label="Loading messages" aria-busy="true" className="divide-y divide-line/70">
    {Array.from({ length: 7 }, (_, index) => (
      <li key={index} className="flex animate-pulse items-center gap-3 px-4 py-4" style={{ animationDelay: `${index * 90}ms` }}>
        <span className="h-4 w-4 rounded bg-raised" />
        <span className="h-4 w-4 rounded-full bg-raised" />
        <span className="flex-1 space-y-2">
          <span className="block h-3 w-1/3 rounded bg-raised" />
          <span className="block h-3 w-4/5 rounded bg-raised/70" />
        </span>
        <span className="h-3 w-10 rounded bg-raised" />
      </li>
    ))}
  </ul>
);
