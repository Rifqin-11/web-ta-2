type LiveSearchBarProps = {
  fromValue: string;
  toValue: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onSubmit: () => void;
  showOriginField: boolean;
  onBackToDestination: () => void;
  panelOpen: boolean;
  fromSuggestions: string[];
  toSuggestions: string[];
  isSearching?: boolean;
};

export function LiveSearchBar({
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  onSubmit,
  showOriginField,
  onBackToDestination,
  panelOpen,
  fromSuggestions,
  toSuggestions,
  isSearching = false,
}: LiveSearchBarProps) {
  const filteredFromSuggestions = fromSuggestions.filter((name) =>
    name.toLowerCase().includes(fromValue.trim().toLowerCase()),
  );
  const filteredToSuggestions = toSuggestions.filter((name) =>
    name.toLowerCase().includes(toValue.trim().toLowerCase()),
  );

  return (
    <form
      className={`absolute left-1/2 top-3 z-50 w-[min(96vw,620px)] -translate-x-1/2 rounded-2xl border border-white/40 bg-white/90 p-2 shadow-[0_12px_40px_rgba(15,23,42,0.15)] backdrop-blur-xl xl:translate-x-0 xl:top-4 ${
        panelOpen
          ? "xl:left-[calc(1rem+4.5rem+1rem+25rem+1rem)]"
          : "xl:left-[calc(1rem+4.5rem+1rem)]"
      }`}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div
        className={`grid gap-1.5 xl:gap-2 ${showOriginField ? "grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto]" : "grid-cols-[1fr_auto]"}`}
      >
        {showOriginField ? (
          <div className="relative">
            <input
              className="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[14px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-300 focus:ring-2 focus:ring-slate-200 xl:h-10 xl:text-[13px]"
              placeholder="Dari mana? (cth: Geologi)"
              aria-label="Dari lokasi asal"
              value={fromValue}
              onChange={(event) => onFromChange(event.target.value)}
              list="from-halte-suggestions"
            />
            <datalist id="from-halte-suggestions">
              {filteredFromSuggestions.slice(0, 8).map((name) => (
                <option key={`from-${name}`} value={name} />
              ))}
            </datalist>
          </div>
        ) : null}
        <div className="relative">
          <input
            className="h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-[14px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-300 focus:ring-2 focus:ring-slate-200 xl:h-10 xl:text-[13px]"
            placeholder="Ke mana? (cth: Hukum)"
            aria-label="Ke lokasi tujuan"
            value={toValue}
            onChange={(event) => onToChange(event.target.value)}
            list="to-halte-suggestions"
          />
          <datalist id="to-halte-suggestions">
            {filteredToSuggestions.slice(0, 8).map((name) => (
              <option key={`to-${name}`} value={name} />
            ))}
          </datalist>
        </div>
        {showOriginField ? (
          <button
            type="button"
            onClick={onBackToDestination}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-slate-600 transition active:bg-slate-100 xl:h-10 xl:w-10 xl:hover:bg-slate-50"
            aria-label="Ubah tujuan"
            title="Ubah tujuan"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5 xl:h-4 xl:w-4"
            >
              <path d="m6 6 12 12" />
              <path d="m18 6-12 12" />
            </svg>
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isSearching}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0f1a3b] text-white transition active:bg-[#1a2f68] disabled:cursor-not-allowed disabled:opacity-50 xl:h-10 xl:w-10 xl:hover:bg-[#1a2f68]"
          aria-label={showOriginField ? "Cari rute" : "Cari tujuan"}
          title={showOriginField ? "Cari rute" : "Cari tujuan"}
        >
          {isSearching ? (
            <svg className="h-5 w-5 animate-spin xl:h-4 xl:w-4" viewBox="0 0 24 24">
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
                opacity="0.25"
              />
              <path
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5 xl:h-4 xl:w-4"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
