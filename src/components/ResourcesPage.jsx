import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Mic,
  Music,
  Headphones,
  FileText,
  Smartphone,
  HeartHandshake,
  Video,
  Sparkles,
  Search,
  X,
  ExternalLink,
  Download,
  Play,
  FileDown,
  Layers,
  Tag,
  Eye,
} from 'lucide-react';
import SectionHeading from './SectionHeading';

export function getCategoryIcon(typeOrCategory, className = 'h-5 w-5 text-rc-terracotta') {
  const t = (typeOrCategory || '').toLowerCase();
  if (t.includes('worksheet') || t.includes('workbook') || t.includes('pdf') || t.includes('guide') || t.includes('template')) {
    return <FileText className={className} />;
  }
  if (t.includes('book') || t.includes('reading') || t.includes('journal')) {
    return <BookOpen className={className} />;
  }
  if (t.includes('video') || t.includes('watch') || t.includes('film') || t.includes('youtube')) {
    return <Video className={className} />;
  }
  if (t.includes('sermon') || t.includes('message') || t.includes('preach')) {
    return <Mic className={className} />;
  }
  if (t.includes('music') || t.includes('worship') || t.includes('song')) {
    return <Music className={className} />;
  }
  if (t.includes('podcast') || t.includes('audio')) {
    return <Headphones className={className} />;
  }
  if (t.includes('article') || t.includes('essay') || t.includes('blog') || t.includes('reflection')) {
    return <FileText className={className} />;
  }
  if (t.includes('app') || t.includes('mobile')) {
    return <Smartphone className={className} />;
  }
  if (t.includes('crisis') || t.includes('hotline') || t.includes('support')) {
    return <HeartHandshake className={className} />;
  }
  return <Sparkles className={className} />;
}

export function resourceLinkLabel(item) {
  if (item.buttonLabel && item.buttonLabel.trim()) {
    return item.buttonLabel.trim();
  }
  if (item.fileType === 'pdf' || (item.fileName && item.fileName.toLowerCase().endsWith('.pdf'))) {
    return 'View / Download PDF';
  }
  if (item.fileType === 'video' || (item.linkUrl && (item.linkUrl.includes('youtube') || item.linkUrl.includes('vimeo')))) {
    return 'Watch Video';
  }
  if (item.fileType === 'image') {
    return 'View Graphic';
  }
  const type = (item.type || item.category || '').toLowerCase();
  if (type.includes('worksheet') || type.includes('workbook')) return 'Open Worksheet';
  if (type.includes('book')) return 'Get Book';
  if (type.includes('sermon') || type.includes('music') || type.includes('podcast') || type.includes('audio')) {
    return 'Listen';
  }
  if (type.includes('video') || type.includes('watch')) return 'Watch';
  if (type.includes('article') || type.includes('read')) return 'Read Article';
  if (type.includes('app')) return 'Open App';
  return 'Explore Resource';
}

export default function ResourcesPage({
  resources = [],
  categories = [],
  issues = [],
  resourceTypes = [],
  onBack,
}) {
  const [selectedIssue, setSelectedIssue] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMediaModal, setActiveMediaModal] = useState(null);

  // Collect unique issues present in resources
  const availableIssues = useMemo(() => {
    const set = new Set();
    // Default standard issues
    ['Anxiety', 'Depression', 'Grief & Loss', 'Trauma', 'Relationships', 'Burnout & Stress'].forEach((i) => set.add(i));
    (issues || []).forEach((i) => set.add(i));
    resources.forEach((r) => {
      if (r.issue && r.issue.trim()) set.add(r.issue.trim());
    });
    return Array.from(set);
  }, [resources, issues]);

  // Collect unique resource types present in resources
  const availableTypes = useMemo(() => {
    const set = new Set();
    ['Worksheet', 'Book', 'Sermon', 'Podcast', 'Article', 'Video', 'Audio Guide'].forEach((t) => set.add(t));
    (resourceTypes || []).forEach((t) => set.add(t));
    (categories || []).forEach((c) => set.add(c));
    resources.forEach((r) => {
      if (r.type && r.type.trim()) set.add(r.type.trim());
      else if (r.category && r.category.trim()) set.add(r.category.trim());
    });
    return Array.from(set);
  }, [resources, resourceTypes, categories]);

  // Filter resources
  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      const itemIssue = item.issue || 'General';
      const itemType = item.type || item.category || 'Resource';

      const matchesIssue =
        selectedIssue === 'All' ||
        itemIssue.toLowerCase() === selectedIssue.toLowerCase();

      const matchesType =
        selectedType === 'All' ||
        itemType.toLowerCase() === selectedType.toLowerCase();

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.author && item.author.toLowerCase().includes(q)) ||
        (item.note && item.note.toLowerCase().includes(q)) ||
        (item.about && item.about.toLowerCase().includes(q)) ||
        (item.issue && item.issue.toLowerCase().includes(q)) ||
        (item.type && item.type.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q));

      return matchesIssue && matchesType && matchesSearch;
    });
  }, [resources, selectedIssue, selectedType, searchQuery]);

  // Group filtered resources by Issue for clear sectioning
  const groupedByIssue = useMemo(() => {
    const map = new Map();
    filteredResources.forEach((r) => {
      const issueKey = r.issue && r.issue.trim() ? r.issue.trim() : 'General Healing & Growth';
      if (!map.has(issueKey)) {
        map.set(issueKey, []);
      }
      map.get(issueKey).push(r);
    });
    return Array.from(map.entries()).map(([issue, items]) => ({
      issue,
      items,
    }));
  }, [filteredResources]);

  function handleActionClick(item) {
    // If it has an uploaded PDF, video, or image file
    if (item.fileUrl) {
      if (item.fileType === 'pdf' || (item.fileName && item.fileName.toLowerCase().endsWith('.pdf'))) {
        setActiveMediaModal({
          type: 'pdf',
          url: item.fileUrl,
          title: item.title || 'Worksheet / Document',
          fileName: item.fileName || 'worksheet.pdf',
        });
        return;
      }
      if (item.fileType === 'video' || (item.fileName && (item.fileName.endsWith('.mp4') || item.fileName.endsWith('.webm')))) {
        setActiveMediaModal({
          type: 'video',
          url: item.fileUrl,
          title: item.title || 'Resource Video',
        });
        return;
      }
      if (item.fileType === 'image') {
        setActiveMediaModal({
          type: 'image',
          url: item.fileUrl,
          title: item.title || 'Resource Image',
        });
        return;
      }
    }

    // If it has a video link (YouTube / Vimeo)
    if (item.linkUrl && (item.linkUrl.includes('youtube.com') || item.linkUrl.includes('youtu.be') || item.linkUrl.includes('vimeo.com'))) {
      setActiveMediaModal({
        type: 'video-embed',
        url: item.linkUrl,
        title: item.title || 'Video Resource',
      });
      return;
    }

    // Otherwise, external link
    if (item.linkUrl) {
      window.open(item.linkUrl, '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <div className="bg-[#F9F5EF] px-4 py-10 md:py-16 sm:px-6 lg:px-8 min-h-screen">
      <div className="mx-auto max-w-6xl">
        {onBack && (
          <button
            onClick={onBack}
            className="group mb-6 inline-flex items-center gap-2 font-display text-sm font-semibold text-rc-terracotta transition-colors hover:text-rc-terracotta-dark"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Back to Home</span>
          </button>
        )}

        <SectionHeading
          title="Resources & Soul Care Library"
          subtitle="Clinically responsible, faith-anchored worksheets, books, videos, sermons, and guides organized by life issue."
        />

        {/* Search Bar */}
        <div className="mb-8 space-y-5">
          <div className="relative mx-auto max-w-lg">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search by topic, issue, worksheet title, or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-11 pr-10 shadow-sm bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Issue Section Filter Tabs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 font-sans">
                Browse by Issue / Life Area:
              </span>
              {(selectedIssue !== 'All' || selectedType !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIssue('All');
                    setSelectedType('All');
                    setSearchQuery('');
                  }}
                  className="text-xs font-semibold text-rc-terracotta hover:underline"
                >
                  Reset all filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIssue('All')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  selectedIssue === 'All'
                    ? 'bg-[#1D3B33] text-white shadow-xs'
                    : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200/70'
                }`}
              >
                All Issues ({resources.length})
              </button>

              {availableIssues.map((issue) => {
                const count = resources.filter(
                  (r) => (r.issue || 'General').toLowerCase() === issue.toLowerCase()
                ).length;
                const isSelected = selectedIssue.toLowerCase() === issue.toLowerCase();
                return (
                  <button
                    key={issue}
                    type="button"
                    onClick={() => setSelectedIssue(issue)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                      isSelected
                        ? 'bg-[#1D3B33] text-white shadow-xs'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200/70'
                    }`}
                  >
                    <span>{issue}</span>
                    {count > 0 && <span className="ml-1 opacity-70">({count})</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resource Type / Format Filter Pills */}
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 font-sans">
              Filter by Format:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedType('All')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                  selectedType === 'All'
                    ? 'bg-rc-terracotta text-white shadow-xs'
                    : 'bg-[#FAF6F0] hover:bg-[#F2ECE3] text-stone-600 border border-[#E8DFD3]'
                }`}
              >
                <span>All Formats</span>
              </button>

              {availableTypes.map((type) => {
                const count = resources.filter(
                  (r) => (r.type || r.category || '').toLowerCase() === type.toLowerCase()
                ).length;
                const isSelected = selectedType.toLowerCase() === type.toLowerCase();
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedType(type)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-rc-terracotta text-white shadow-xs'
                        : 'bg-[#FAF6F0] hover:bg-[#F2ECE3] text-stone-600 border border-[#E8DFD3]'
                    }`}
                  >
                    {getCategoryIcon(type, `h-3 w-3 ${isSelected ? 'text-white' : 'text-rc-terracotta'}`)}
                    <span>{type}</span>
                    {count > 0 && <span className="opacity-70">({count})</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resources Grid organized by Issue Sections */}
        {groupedByIssue.length === 0 ? (
          <div className="mx-auto max-w-md rounded-3xl border border-stone-200/80 bg-white p-8 text-center shadow-sm">
            <p className="font-serif text-lg text-stone-700">No resources found</p>
            <p className="mt-1 text-sm text-stone-500">
              We couldn&apos;t find any resources matching your selected issue or search criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedIssue('All');
                setSelectedType('All');
                setSearchQuery('');
              }}
              className="btn-primary-sm mt-4"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-14">
            {groupedByIssue.map(({ issue, items }) => (
              <section key={issue} className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#EAE3D6] pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-rc-terracotta" />
                    <h3 className="font-serif text-2xl sm:text-3xl font-normal text-rc-forest-dark">
                      {issue}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-stone-500 font-sans">
                    {items.length} {items.length === 1 ? 'resource' : 'resources'}
                  </span>
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => {
                    const resourceType = item.type || item.category || 'Resource';
                    const hasPdf =
                      item.fileType === 'pdf' ||
                      (item.fileName && item.fileName.toLowerCase().endsWith('.pdf'));
                    const hasVideo =
                      item.fileType === 'video' ||
                      (item.linkUrl &&
                        (item.linkUrl.includes('youtube') || item.linkUrl.includes('vimeo')));
                    const hasAction = item.fileUrl || item.linkUrl;

                    return (
                      <article
                        key={item.id}
                        className="rounded-[28px] bg-white border border-[#EAE3D6] p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                      >
                        <div>
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] border border-[#EAE3D6] px-3 py-1 text-xxs font-semibold uppercase tracking-wider text-rc-forest-dark">
                              {getCategoryIcon(resourceType, 'h-3 w-3 text-rc-terracotta')}
                              <span>{resourceType}</span>
                            </span>

                            {item.badge && (
                              <span className="rounded-full bg-rc-terracotta/10 px-2.5 py-0.5 text-xxs font-bold text-rc-terracotta">
                                {item.badge}
                              </span>
                            )}
                          </div>

                          {/* Cover Image if present */}
                          {item.imageUrl && (
                            <div className="relative mb-4 h-40 w-full overflow-hidden rounded-2xl bg-stone-100 border border-stone-100">
                              <img
                                src={item.imageUrl}
                                alt={item.title || 'Resource thumbnail'}
                                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                              />
                            </div>
                          )}

                          {/* Title */}
                          <h4 className="font-serif text-xl font-normal text-rc-forest-dark leading-snug">
                            {item.title || 'Untitled Resource'}
                          </h4>

                          {/* Author / Creator */}
                          {item.author && (
                            <p className="mt-1 text-xs font-semibold text-rc-terracotta font-sans">
                              by {item.author}
                            </p>
                          )}

                          {/* Description / Note */}
                          {(item.note || item.about) && (
                            <p className="mt-3 text-sm text-stone-600 leading-relaxed font-sans line-clamp-3">
                              {item.note || item.about}
                            </p>
                          )}

                          {/* Attached File Indicator */}
                          {item.fileName && (
                            <div className="mt-3 flex items-center gap-1.5 text-xxs font-medium text-stone-500 bg-stone-50 rounded-lg p-2 border border-stone-100">
                              <FileDown className="h-3.5 w-3.5 text-rc-terracotta shrink-0" />
                              <span className="truncate">{item.fileName}</span>
                            </div>
                          )}
                        </div>

                        {/* Action Button */}
                        <div className="mt-6 pt-4 border-t border-[#F2ECE3]">
                          {hasAction ? (
                            <button
                              type="button"
                              onClick={() => handleActionClick(item)}
                              className="btn-primary w-full text-xs font-semibold py-2.5 inline-flex items-center justify-center gap-2 shadow-xs"
                            >
                              {hasPdf ? (
                                <Download className="h-3.5 w-3.5" />
                              ) : hasVideo ? (
                                <Play className="h-3.5 w-3.5" />
                              ) : (
                                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                              )}
                              <span>{resourceLinkLabel(item)}</span>
                            </button>
                          ) : (
                            <p className="text-center text-xs text-stone-400 italic">
                              Resource details coming soon
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* ===================== MEDIA / DOCUMENT VIEWER MODAL ===================== */}
      {activeMediaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-stone-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 bg-[#FAF8F5]">
              <div className="min-w-0 flex-1 pr-4">
                <h3 className="font-serif text-xl font-normal text-rc-forest-dark truncate">
                  {activeMediaModal.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {activeMediaModal.type === 'pdf' && (
                  <a
                    href={activeMediaModal.url}
                    download={activeMediaModal.fileName || 'worksheet.pdf'}
                    className="btn-primary-sm inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActiveMediaModal(null)}
                  className="rounded-full p-2 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-stone-100 flex items-center justify-center min-h-[400px]">
              {activeMediaModal.type === 'pdf' && (
                <iframe
                  src={activeMediaModal.url}
                  title={activeMediaModal.title}
                  className="w-full h-[70vh] rounded-xl border border-stone-300 bg-white"
                />
              )}

              {activeMediaModal.type === 'video' && (
                <video
                  src={activeMediaModal.url}
                  controls
                  autoPlay
                  className="max-h-[70vh] w-auto max-w-full rounded-xl shadow-lg bg-black"
                >
                  Your browser does not support video playback.
                </video>
              )}

              {activeMediaModal.type === 'video-embed' && (
                <div className="w-full aspect-video max-h-[70vh] rounded-xl overflow-hidden shadow-lg bg-black">
                  <iframe
                    src={activeMediaModal.url.replace('watch?v=', 'embed/')}
                    title={activeMediaModal.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              )}

              {activeMediaModal.type === 'image' && (
                <img
                  src={activeMediaModal.url}
                  alt={activeMediaModal.title}
                  className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-lg bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
