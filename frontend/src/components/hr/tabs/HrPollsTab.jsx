// src/components/hr/tabs/HrPollsTab.jsx
import React from 'react';
import { Vote, Plus, Calendar, CheckCircle2, Clock, BarChart3, Edit3, Trash2 } from 'lucide-react';
import HrHeroShell from '../HrHeroShell';

export default function HrPollsTab({
  announcements,
  displayedAnnouncements,
  pollFilter,
  setPollFilter,
  getPollStats,
  onCreateClick,
  onEditPost,
  onDeletePost,
  onInspectVoters,
  headerTitle = 'Office Polls & Announcements',
  onSync,
  isLoading = false,
}) {
  const pollsCount = announcements.filter(
    (a) => a.name?.startsWith('POLL-') || (a.announcement && /Options:\s*/i.test(a.announcement))
  ).length;

  const announcementsCount = announcements.filter(
    (a) => !a.name?.startsWith('POLL-') && !(a.announcement && /Options:\s*/i.test(a.announcement))
  ).length;

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Header & Filter Controls Strip in ONE Orange Hero Container */}
      <HrHeroShell title={headerTitle} onSync={onSync} isLoading={isLoading}>
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center font-bold">
            <Vote size={18} />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Office Polls &amp; Announcements
          </h3>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end flex-wrap">
          {/* Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-white/80 rounded-xl text-xs font-bold text-slate-600 border border-slate-200/60">
            <button
              type="button"
              onClick={() => setPollFilter('polls')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                pollFilter === 'polls'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Office Polls ({pollsCount})
            </button>
            <button
              type="button"
              onClick={() => setPollFilter('announcements')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                pollFilter === 'announcements'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Announcements ({announcementsCount})
            </button>
          </div>

          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus size={14} />
            <span>+ Create New</span>
          </button>
        </div>
      </div>
      </HrHeroShell>

      {/* Items List */}
      <div className="space-y-5">
        {displayedAnnouncements.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
            <Vote size={32} className="mx-auto text-slate-300 mb-2" />
            <h4 className="text-sm font-bold text-slate-700">No Posts in this Category</h4>
            <p className="text-xs text-slate-400 mt-1">Create a new office poll or broadcast an announcement above.</p>
          </div>
        ) : (
          displayedAnnouncements.map((ann) => {
            const isPoll = ann.name?.startsWith('POLL-') || (ann.announcement && /Options:\s*/i.test(ann.announcement));

            // CASE 1: OFFICE POLL CARD WITH VOTING GRAPHS & BARS
            if (isPoll) {
              const stats = getPollStats(ann);
              const cleanDescription = (ann.announcement || '')
                .replace(/<p><strong>Options:<\/strong>[^<]*<\/p>/gi, '')
                .replace(/<strong>Options:<\/strong>[^<]*/gi, '')
                .replace(/<p><strong>Category:<\/strong>[^<]*<\/p>/gi, '')
                .trim();

              return (
                <div
                  key={ann.id}
                  className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-all space-y-6"
                >
                  {/* Top Row: Ref, Status, Deadline */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center font-bold text-xs shrink-0">
                        <Vote size={16} />
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-md border border-orange-200">
                          {ann.name || `POLL-${ann.id}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                          <span>Live Workplace Poll</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                      <Calendar size={13} className="text-slate-400" />
                      <span>
                        Valid until: <strong className="text-slate-800">{ann.date_end || '1 Day'}</strong>
                      </span>
                      {onEditPost && (
                        <button
                          type="button"
                          onClick={() => onEditPost(ann)}
                          title="Edit poll"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </button>
                      )}
                      {onDeletePost && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(ann)}
                          title="Remove poll"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Poll Title & Description */}
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                      {ann.announcement_reason || 'Office Pulse Poll'}
                    </h3>
                    {cleanDescription && (
                      <div
                        className="text-xs text-slate-600 mt-1.5 leading-relaxed prose prose-xs max-w-none"
                        dangerouslySetInnerHTML={{ __html: cleanDescription }}
                      />
                    )}
                  </div>

                  {/* 1. TURNOUT GRAPH & METRICS (VOTED VS NOT VOTED) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-700 uppercase tracking-wider text-[11px]">
                        Participation
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {/* Voted Metric Card */}
                      <div
                        onClick={() =>
                          onInspectVoters({
                            pollTitle: ann.announcement_reason || 'Office Poll',
                            pollId: ann.id,
                            announcement: ann.announcement,
                            filterType: 'voted',
                            employeesList: stats.votedEmployees,
                            stats,
                          })
                        }
                        className="group bg-gradient-to-br from-orange-50 to-orange-50 hover:from-orange-100 hover:to-orange-100 border border-orange-200 rounded-2xl p-4 transition-all cursor-pointer shadow-2xs hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#FDF1E6] border border-[#F5D5B8] text-[#F28C28] flex items-center justify-center font-bold text-xs shadow-2xs">
                              <CheckCircle2 size={15} />
                            </div>
                            <span className="text-xs font-bold text-orange-900 uppercase tracking-wide">
                              Employees Voted
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-orange-800 bg-white/90 px-2 py-0.5 rounded-full border border-orange-200 shadow-2xs group-hover:bg-orange-600 group-hover:text-white transition-colors">
                            View Names &rarr;
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-orange-900">
                            {stats.votedCount}
                          </span>
                          <span className="text-xs font-semibold text-orange-700">
                            / {stats.totalHeadcount} employees ({stats.votedPercentage}%)
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-orange-200 h-2 rounded-full overflow-hidden mt-3">
                          <div
                            className="bg-orange-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${stats.votedPercentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Not Voted Metric Card */}
                      <div
                        onClick={() =>
                          onInspectVoters({
                            pollTitle: ann.announcement_reason || 'Office Poll',
                            pollId: ann.id,
                            announcement: ann.announcement,
                            filterType: 'not_voted',
                            employeesList: stats.notVotedEmployees,
                            stats,
                          })
                        }
                        className="group bg-gradient-to-br from-orange-50 to-orange-50/40 hover:from-orange-100 hover:to-orange-100/50 border border-orange-200 rounded-2xl p-4 transition-all cursor-pointer shadow-2xs hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#FDF1E6] border border-[#F5D5B8] text-[#F28C28] flex items-center justify-center font-bold text-xs shadow-2xs">
                              <Clock size={15} />
                            </div>
                            <span className="text-xs font-bold text-orange-900 uppercase tracking-wide">
                              Not Voted Yet
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-orange-800 bg-white/90 px-2 py-0.5 rounded-full border border-orange-200 shadow-2xs group-hover:bg-orange-600 group-hover:text-white transition-colors">
                            View Names &rarr;
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-orange-900">
                            {stats.notVotedCount}
                          </span>
                          <span className="text-xs font-semibold text-orange-700">
                            / {stats.totalHeadcount} employees ({stats.notVotedPercentage}%)
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-orange-200 h-2 rounded-full overflow-hidden mt-3">
                          <div
                            className="bg-orange-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${stats.notVotedPercentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. OPTIONS BAR GRAPH (BARS HIGHER FOR MORE VOTES) */}
                  <div className="bg-slate-50/90 rounded-2xl p-5 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart3 size={16} className="text-slate-900" />
                        <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                          Option Votes
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-lg border border-orange-200 shadow-2xs">
                        {stats.votedCount} Total Cast
                      </span>
                    </div>

                    {/* Bar Canvas */}
                    <div className="h-56 w-full pt-10 pb-2 px-4 flex items-end justify-around gap-6 sm:gap-12 border-b border-slate-200/90 relative">
                      <div className="absolute inset-x-0 top-0 border-b border-dashed border-slate-200 pointer-events-none" />
                      <div className="absolute inset-x-0 top-1/4 border-b border-dashed border-slate-200 pointer-events-none" />
                      <div className="absolute inset-x-0 top-2/4 border-b border-dashed border-slate-200 pointer-events-none" />
                      <div className="absolute inset-x-0 top-3/4 border-b border-dashed border-slate-200 pointer-events-none" />

                      {stats.options.map((opt, optIdx) => {
                        const isMax = opt.votes > 0 && opt.votes === stats.maxVotes;
                        const heightPercent = stats.maxVotes > 0
                          ? Math.max(14, Math.round((opt.votes / stats.maxVotes) * 90))
                          : 14;

                        const colorSchemes = [
                          {
                            barGradient: 'from-slate-700 to-slate-800',
                            badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
                          },
                          {
                            barGradient: 'from-orange-500 to-orange-600',
                            badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
                          },
                          {
                            barGradient: 'from-orange-700 via-orange-600 to-orange-500',
                            badgeBg: 'bg-orange-100 text-orange-900 border-orange-200',
                          },
                          {
                            barGradient: 'from-orange-600 via-orange-500 to-orange-400',
                            badgeBg: 'bg-orange-100 text-orange-900 border-orange-200',
                          },
                        ];
                        const scheme = colorSchemes[optIdx % colorSchemes.length];

                        return (
                          <div
                            key={opt.id}
                            onClick={() =>
                              onInspectVoters({
                                pollTitle: ann.announcement_reason || 'Office Poll',
                                pollId: ann.id,
                                announcement: ann.announcement,
                                filterType: 'option',
                                optionId: opt.id,
                                optionLetter: opt.letter,
                                optionLabel: opt.label,
                                employeesList: opt.voters,
                                stats,
                              })
                            }
                            className="flex-1 max-w-[150px] h-full flex flex-col justify-end items-center group cursor-pointer relative z-10 transition-transform active:scale-95"
                            title={`Option ${opt.letter}: ${opt.label} (${opt.votes} votes) - Click to see voters`}
                          >
                            {/* Top floating vote badge */}
                            <div className="mb-2 transition-transform duration-200 group-hover:-translate-y-1">
                              <span
                                className={`inline-flex items-center gap-1 font-mono font-black text-xs px-2.5 py-1 rounded-lg border shadow-xs ${scheme.badgeBg}`}
                              >
                                <span>{opt.votes}</span>
                                <span className="text-[10px] opacity-80 font-normal">
                                  ({opt.percentage}%)
                                </span>
                              </span>
                            </div>

                            {/* Vertical Bar (Heights increase with votes) */}
                            <div className="w-full flex items-end justify-center">
                              <div
                                style={{ height: `${Math.max(20, Math.round((heightPercent / 100) * 145))}px` }}
                                className={`w-14 sm:w-20 rounded-t-2xl bg-gradient-to-t ${scheme.barGradient} shadow-md transition-all duration-500 relative group-hover:brightness-110 group-hover:shadow-lg border-t-2 border-x-2 border-white/40`}
                              >
                                <div className="absolute inset-x-0 top-0 h-1/2 bg-white/15 rounded-t-2xl pointer-events-none" />
                                {isMax && opt.votes > 0 && (
                                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-orange-400 text-orange-900 flex items-center justify-center font-bold text-[10px] shadow-sm border border-white">
                                    ★
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* X-Axis Labels */}
                    <div className="pt-3 px-4 flex justify-around gap-6 sm:gap-12">
                      {stats.options.map((opt) => (
                        <div
                          key={opt.id}
                          onClick={() =>
                            onInspectVoters({
                              pollTitle: ann.announcement_reason || 'Office Poll',
                              pollId: ann.id,
                              announcement: ann.announcement,
                              filterType: 'option',
                              optionId: opt.id,
                              optionLetter: opt.letter,
                              optionLabel: opt.label,
                              employeesList: opt.voters,
                              stats,
                            })
                          }
                          className="flex-1 max-w-[150px] text-center cursor-pointer group"
                        >
                          <div className="inline-flex items-center gap-1.5 justify-center mb-1">
                            <span className="w-6 h-6 rounded-lg bg-slate-800 text-white font-black text-xs flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-colors shadow-2xs">
                              {opt.letter}
                            </span>
                            <span className="text-xs font-bold text-slate-800 group-hover:text-black transition-colors truncate max-w-[100px]">
                              {opt.label}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-semibold group-hover:text-orange-600 transition-colors">
                            {opt.votes} {opt.votes === 1 ? 'voter' : 'voters'} • View list &rarr;
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            // CASE 2: COMPANY ANNOUNCEMENT CARD
            return (
              <div
                key={ann.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-sm transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-orange-700 bg-orange-50 border-orange-200">
                        {ann.name || `ANN-${ann.id}`}
                      </span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border text-slate-700 bg-slate-100 border-slate-200">
                        Announcement
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onEditPost && (
                        <button
                          type="button"
                          onClick={() => onEditPost(ann)}
                          title="Edit announcement"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold cursor-pointer"
                        >
                          <Edit3 size={11} /> Edit
                        </button>
                      )}
                      {onDeletePost && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(ann)}
                          title="Remove announcement"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 border border-slate-200 text-[10px] font-bold cursor-pointer"
                        >
                          <Trash2 size={11} /> Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <h4 className="text-sm font-black text-slate-900 leading-snug">
                    {ann.announcement_reason || 'Official Notice'}
                  </h4>

                  <div
                    className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed prose prose-xs max-w-none"
                    dangerouslySetInnerHTML={{ __html: ann.announcement || '' }}
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Valid until: {ann.date_end || '2026-12-31'}</span>
                  <span className="font-semibold text-orange-600">
                    Broadcasted to All Staff
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
