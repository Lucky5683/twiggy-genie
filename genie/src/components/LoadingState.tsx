export function LoadingState({ message = 'Finding delicious food near you...' }: { message?: string }) {
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-stone-500">{message}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse overflow-hidden rounded-2xl border border-stone-200/80 bg-white"
          >
            <div className="h-40 bg-stone-200/70" />
            <div className="space-y-2.5 p-4">
              <div className="h-4 w-3/4 rounded bg-stone-200/70" />
              <div className="h-3 w-1/2 rounded bg-stone-200/60" />
              <div className="flex justify-between pt-2">
                <div className="h-5 w-16 rounded bg-stone-200/70" />
                <div className="h-8 w-20 rounded-lg bg-stone-200/70" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
