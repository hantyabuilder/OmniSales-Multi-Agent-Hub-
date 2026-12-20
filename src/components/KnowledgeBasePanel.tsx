import { RotateCcw, Save } from "lucide-react";

interface KnowledgeBasePanelProps {
  draftValue: string;
  savedValue: string;
  onDraftChange: (val: string) => void;
  onSave: () => void;
  onResetDefault: () => void;
  justSaved: boolean;
  expanded?: boolean;
}

export function KnowledgeBasePanel({
  draftValue,
  savedValue,
  onDraftChange,
  onSave,
  onResetDefault,
  justSaved,
  expanded = false,
}: KnowledgeBasePanelProps) {
  const isDirty = draftValue !== savedValue;

  return (
    <section
      aria-label="Katalog dan Aturan Bisnis"
      className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col min-h-0 ${
        expanded ? "h-full" : "flex-1 min-h-[250px]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 shrink-0">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900">
            Katalog &amp; Aturan Bisnis
          </h2>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Sumber pengetahuan aktif untuk semua agen (harga, promo, pesanan, SOP).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Default
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!isDirty}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-[#0F766E] rounded-md hover:bg-[#0D655E] transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Simpan
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 mt-3">
        <label htmlFor="knowledge-base-editor" className="sr-only">
          Editor Katalog dan Aturan Bisnis
        </label>
        <textarea
          id="knowledge-base-editor"
          value={draftValue}
          onChange={(e) => onDraftChange(e.target.value)}
          spellCheck={false}
          className="flex-1 w-full min-h-[160px] resize-none rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-slate-800 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 pane-scroll"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>
            {justSaved
              ? "Perubahan disimpan dan langsung dipakai agen."
              : isDirty
                ? "Ada perubahan belum disimpan — agen akan memakai teks tersimpan terakhir."
                : "Tersinkronisasi otomatis dengan browser Anda."}
          </span>
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0 ml-2">
            {draftValue.length.toLocaleString("id-ID")} karakter
          </span>
        </div>
      </div>
    </section>
  );
}
