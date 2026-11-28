import { useState, useMemo } from 'react';
import {
  X,
  Phone,
  MessageSquare,
  ShieldAlert,
  Search,
  ExternalLink,
  MapPin,
  Clock,
  Globe,
  HeartHandshake,
  CheckCircle2,
} from 'lucide-react';
import { CANADIAN_REGIONS } from '../data/crisisLines';

export default function CrisisModal({
  isOpen,
  onClose,
  crisisLines = [],
}) {
  const [selectedRegion, setSelectedRegion] = useState('All Regions');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLines = useMemo(() => {
    return crisisLines.filter((line) => {
      const matchesRegion =
        selectedRegion === 'All Regions' ||
        line.region?.toLowerCase() === selectedRegion.toLowerCase() ||
        (selectedRegion !== 'National' && line.region === 'National');

      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        line.name?.toLowerCase().includes(q) ||
        line.category?.toLowerCase().includes(q) ||
        line.phone?.toLowerCase().includes(q) ||
        line.region?.toLowerCase().includes(q) ||
        line.description?.toLowerCase().includes(q) ||
        line.languages?.toLowerCase().includes(q);

      return matchesRegion && matchesQuery;
    });
  }, [crisisLines, selectedRegion, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-3 sm:p-5 backdrop-blur-sm animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-directory-title"
    >
      <div className="relative my-auto w-full max-w-4xl max-h-[92vh] flex flex-col rounded-[32px] bg-[#FAF8F5] border border-[#EBE3D6] shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="bg-[#1D3B33] text-white px-6 py-6 sm:px-8 sm:py-7 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 rounded-full p-2 text-stone-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close crisis directory"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-rc-dusty mb-1.5 font-sans text-xs font-bold tracking-[0.2em] uppercase">
            <ShieldAlert className="h-4 w-4" />
            <span>Emergency & Crisis Support Directory</span>
          </div>

          <h2
            id="crisis-directory-title"
            className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight text-white"
          >
            Find Immediate Support in Canada
          </h2>

          <p className="mt-2 text-sm text-[#D8E4DE] max-w-2xl font-sans leading-relaxed">
            Rapha Cares is a resource directory, not an emergency crisis service. If you or someone you know is in distress, free, verified, and confidential help is available right now across Canada.
          </p>

          {/* Quick 4 One-Tap Action Buttons */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <a
              href="tel:911"
              className="flex items-center justify-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white px-4 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>Call 911 (Danger)</span>
            </a>

            <a
              href="tel:988"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#DDA17B] hover:bg-[#c98e69] text-white px-4 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>Call / Text 988</span>
            </a>

            <a
              href="tel:18006686868"
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 text-white px-4 py-3 text-xs sm:text-sm font-semibold backdrop-blur-xs transition-all"
            >
              <HeartHandshake className="h-4 w-4 shrink-0" />
              <span>Kids Help Phone</span>
            </a>

            <a
              href="tel:211"
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 text-white px-4 py-3 text-xs sm:text-sm font-semibold backdrop-blur-xs transition-all"
            >
              <Globe className="h-4 w-4 shrink-0" />
              <span>Dial 211 (Shelter/Food)</span>
            </a>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 sm:p-6 bg-white border-b border-[#EAE3D6] shrink-0 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search by topic (e.g. violence, youth, suicide, assault), city, language..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field py-2.5 pl-10 pr-4 text-xs sm:text-sm w-full bg-[#FAF8F5] border-stone-200"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="w-full sm:w-auto shrink-0">
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="input-field py-2.5 px-3 text-xs sm:text-sm w-full sm:w-60 bg-[#FAF8F5] font-semibold text-stone-700 border-stone-200"
              >
                {CANADIAN_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Hotlines Scrollable List */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {filteredLines.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-stone-200/80 p-8">
              <p className="font-serif text-lg text-stone-700">No specific lines found for &ldquo;{searchQuery}&rdquo;</p>
              <p className="text-xs text-stone-500 mt-1">
                You can always call <strong>988</strong> for suicide or emotional crisis support, or <strong>911</strong> in an emergency.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedRegion('All Regions');
                }}
                className="btn-primary-sm mt-4"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredLines.map((line) => {
              const cleanPhone = (line.phone || '').replace(/[^0-9]/g, '');
              const cleanAltPhone = (line.altPhone || '').replace(/[^0-9]/g, '');
              const cleanText = (line.text || '').replace(/[^0-9]/g, '');

              return (
                <article
                  key={line.id}
                  className={`rounded-2xl border p-5 transition-all bg-white hover:shadow-md ${
                    line.urgent
                      ? 'border-red-200/80 bg-gradient-to-r from-red-50/30 to-white'
                      : 'border-[#EAE3D6]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#F2ECE3] px-2.5 py-0.5 text-xxs font-bold uppercase tracking-wider text-[#1E2B25]">
                          <MapPin className="h-3 w-3 text-rc-terracotta" />
                          {line.region}
                        </span>
                        {line.category && (
                          <span className="rounded-md bg-stone-100 px-2.5 py-0.5 text-xxs font-medium text-stone-600">
                            {line.category}
                          </span>
                        )}
                        {line.verified && (
                          <span className="inline-flex items-center gap-1 text-xxs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 rounded-full px-2 py-0.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            {line.verified}
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-lg sm:text-xl font-normal text-[#1E2B25]">
                        {line.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-sans">
                        {line.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 pt-1 text-xs text-stone-500 font-sans">
                        {line.hours && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-rc-terracotta" />
                            <span>{line.hours}</span>
                          </span>
                        )}
                        {line.languages && (
                          <span className="inline-flex items-center gap-1">
                            <Globe className="h-3.5 w-3.5 text-rc-terracotta" />
                            <span>{line.languages}</span>
                          </span>
                        )}
                      </div>

                      {line.textInstruction && (
                        <p className="text-xs text-rc-terracotta-dark font-medium bg-[#FBF4F1] border border-[#F0DFDA] rounded-xl px-3 py-1.5 mt-2">
                          {line.textInstruction}
                        </p>
                      )}
                    </div>

                    {/* Action Call / Text Buttons */}
                    <div className="flex flex-row sm:flex-col items-stretch gap-2 shrink-0 pt-2 sm:pt-0">
                      {line.phone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="btn-primary text-xs font-semibold py-2 px-4 inline-flex items-center justify-center gap-1.5 shadow-xs flex-1 sm:flex-initial"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call {line.phoneDisplay || line.phone}</span>
                        </a>
                      )}

                      {line.altPhone && (
                        <a
                          href={`tel:${cleanAltPhone}`}
                          className="rounded-xl border border-stone-300 hover:border-rc-terracotta bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-rc-terracotta inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Phone className="h-3 w-3" />
                          <span>Alt: {line.altPhone}</span>
                        </a>
                      )}

                      {line.text && (
                        <a
                          href={`sms:${cleanText}`}
                          className="rounded-xl bg-[#1D3B33] hover:bg-[#284f45] text-white px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors flex-1 sm:flex-initial"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Text {line.text}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Footer info banner */}
        <div className="bg-[#FAF8F5] border-t border-[#EAE3D6] px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-stone-500 font-sans">
            Hotlines compiled and verified with official Canadian federal and provincial registries (CRTC, Health Canada, 211).
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-outline-sand text-xs font-semibold py-2 px-5"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
}
