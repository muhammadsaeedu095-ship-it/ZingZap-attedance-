import { useState } from 'react';
import { Building2, CheckCircle2, Lock, Search, X } from 'lucide-react';
import type { Institution } from '../types/attendance';

interface InstitutionCodeSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  institutions: Institution[];
  onSelectInstitution?: (inst: Institution) => void;
}

export function InstitutionCodeSearchModal({
  isOpen,
  onClose,
  institutions,
  onSelectInstitution,
}: InstitutionCodeSearchModalProps) {
  const [codeQuery, setCodeQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [foundInstitution, setFoundInstitution] = useState<Institution | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const clean = codeQuery.trim().toUpperCase();
    if (!clean) return;

    setSearched(true);
    const match = institutions.find(
      (inst) => inst.code.toUpperCase() === clean || inst.id.toUpperCase() === clean,
    );

    if (match) {
      setFoundInstitution(match);
      setErrorMsg(null);
    } else {
      setFoundInstitution(null);
      setErrorMsg('Invalid Institution Code. Please check and try again.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-search-title"
    >
      <div className="w-full max-w-md bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                Public Directory
              </span>
              <h3 id="code-search-title" className="font-display text-lg font-bold text-[#0C2854]">
                Search Institution Code
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#718096] mb-4">
          Enter an institution&apos;s permanent identification code (e.g., <span className="font-mono font-bold text-[#0875DF]">CW-4821</span>) to view its public institutional credentials.
        </p>

        <form onSubmit={handleSearch} className="space-y-3 mb-4">
          <div className="relative">
            <input
              type="text"
              required
              value={codeQuery}
              onChange={(e) => {
                setCodeQuery(e.target.value);
                if (searched) setSearched(false);
              }}
              placeholder="e.g., CW-4821"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-base font-mono font-bold text-[#0C2854] placeholder:text-slate-400 uppercase tracking-wider"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <Search className="w-4 h-4" />
            <span>Verify Institution Code</span>
          </button>
        </form>

        {searched && errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#FFF0F1] border border-[#F04458]/30 text-[#F04458] text-xs font-semibold text-center"
          >
            {errorMsg}
          </div>
        )}

        {searched && foundInstitution && (
          <div className="bg-[#F7FAFE] border border-[#DCE8F5] rounded-2xl p-4 space-y-3 animate-in fade-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0875DF]">
                  Registered Institution
                </span>
                <h4 className="font-display text-base font-bold text-[#0C2854]">
                  {foundInstitution.name}
                </h4>
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#E7F1FC] text-[#0875DF] border border-[#0875DF]/30">
                {foundInstitution.code}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#DCE8F5]">
              <div>
                <span className="text-slate-500 block text-[11px]">Type</span>
                <span className="font-semibold text-slate-800">{foundInstitution.type}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Principal</span>
                <span className="font-semibold text-slate-800">{foundInstitution.principalName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Academic System</span>
                <span className="font-semibold text-slate-800">{foundInstitution.academicSystem}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Classes</span>
                <span className="font-semibold text-slate-800">
                  {foundInstitution.numberOfClasses || foundInstitution.classNames?.length || 4} Classes
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white border border-[#DCE8F5] flex items-center gap-2 text-[11px] text-slate-500">
              <Lock className="w-3.5 h-3.5 text-[#0875DF] shrink-0" />
              <span>
                Student attendance records and private registers are strictly protected.
              </span>
            </div>

            {onSelectInstitution && (
              <button
                type="button"
                onClick={() => onSelectInstitution(foundInstitution)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#20B45A] hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Join This Institution</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
