/** A coin split by the outline of a folder tab. The name next to it is the label. */
export function Logo() {
  return (
    <p className="flex items-center gap-2 sm:gap-2.5">
      <svg viewBox="15 14.5 66 66" className="size-8 sm:size-9" aria-hidden="true">
        <path
          className="fill-ink"
          d="M15.1 45A33 33 0 0 1 80.9 45H61C56.5 45 57.5 35 52 35H34C28.5 35 29.5 45 25 45Z"
        />
        <path
          className="fill-brand"
          d="M15.1 50H26.5C31.5 50 31 40 35.5 40H50.5C55 40 54.5 50 59.5 50H80.9A33 33 0 0 1 15.1 50Z"
        />
      </svg>
      <span className="wide text-xl sm:text-2xl font-extrabold tracking-tight">Saldoteca</span>
    </p>
  );
}
