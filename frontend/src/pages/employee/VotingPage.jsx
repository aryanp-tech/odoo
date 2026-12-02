// src/pages/employee/VotingPage.jsx
// Office Polls & Announcements (Live sync with Odoo 14 hr.announcement - Zero demo data)

import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import CompanyPollsCard from '../../components/employee/CompanyPollsCard';
import { useGetEmployeeDashboardQuery, callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import {
  Megaphone,
  Vote,
  History,
  Calendar,
  BellRing,
} from 'lucide-react';

export default function VotingPage() {
  const user = getStoredSession();
  const { data: dashboardData } = useGetEmployeeDashboardQuery();
  const poll = dashboardData?.poll || null;

  const [announcements, setAnnouncements] = useState([]);
  const [officePolls, setOfficePolls] = useState([]);
  const [activeFilter, setActiveFilter] = useState('polls'); // 'polls' | 'announcements'

  // 1. Fetch live announcements and polls from Odoo hr.announcement
  useEffect(() => {
    async function loadData() {
      try {
        const annRecords = await callOdooKw('hr.announcement', 'search_read', [[]], {
          fields: ['id', 'name', 'announcement_reason', 'announcement', 'date_start', 'date_end', 'state', 'is_announcement'],
          order: 'id desc',
        });
        if (Array.isArray(annRecords)) {
          const pureAnnouncements = annRecords.filter((a) => {
            const name = a.name || '';
            const content = a.announcement || '';
            const isPoll = name.startsWith('POLL-') || /Options:\s*/i.test(content) || /<strong>Options:<\/strong>/i.test(content);
            return !isPoll;
          });
          const pollList = annRecords.filter((a) => {
            const name = a.name || '';
            const content = a.announcement || '';
            return name.startsWith('POLL-') || /Options:\s*/i.test(content) || /<strong>Options:<\/strong>/i.test(content);
          });
          setAnnouncements(pureAnnouncements);
          setOfficePolls(pollList);
        }
      } catch (e) {
        console.warn('Odoo load error in VotingPage:', e);
      }
    }
    loadData();
  }, []);

  const totalVotesCount = poll?.totalVotes || 0;

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800">
      <Sidebar activeTab="polls" />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-5 md:p-6 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto space-y-5">
            {/* 1. Header Banner (#FDF1E6 Main Component) */}
            <div className="bg-[#FDF1E6] p-5 sm:p-6 rounded-3xl border border-[#F5D5B8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white text-[#F28C28] flex items-center justify-center shrink-0 border border-[#F5D5B8]">
                  <Megaphone size={20} />
                </div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                  Office Polls &amp; Announcements
                </h1>
              </div>

              {/* Filter Tabs (Office Polls vs Announcements only - no 'all') */}
              <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-[#E2E8F0] text-xs font-semibold self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveFilter('polls')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeFilter === 'polls'
                      ? 'bg-[#0F172A] text-white font-bold shadow-xs'
                      : 'bg-white text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  <span>Office Polls</span>
                  {officePolls.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-[#F28C28] text-white text-[10px] flex items-center justify-center font-bold">
                      {officePolls.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('announcements')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeFilter === 'announcements'
                      ? 'bg-[#0F172A] text-white font-bold shadow-xs'
                      : 'bg-white text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  <span>Announcements</span>
                  {announcements.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-[#F28C28] text-white text-[10px] flex items-center justify-center font-bold">
                      {announcements.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* 2. Official Announcements Section */}
            {activeFilter === 'announcements' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BellRing size={16} className="text-orange-600" />
                    <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                      Company Announcements &amp; Notices
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {announcements.length} Active {announcements.length === 1 ? 'Notice' : 'Notices'}
                  </span>
                </div>

                {announcements.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-orange-300 transition-all flex flex-col justify-between group"
                      >
                        <div>
                          {/* Header row */}
                          <div className="flex items-start justify-between gap-3 mb-2.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-100 text-[10px] font-black text-orange-700 tracking-wider">
                                {ann.name || `ANN-${ann.id}`}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-700 uppercase">
                                {ann.state === 'approved' ? 'Active Notice' : ann.state || 'General'}
                              </span>
                            </div>
                            {(ann.date_start || ann.date_end) && (
                              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                                <Calendar size={13} />
                                <span>{ann.date_start || 'Immediate'}</span>
                              </div>
                            )}
                          </div>

                          {/* Reason / Title */}
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug">
                            {ann.announcement_reason || 'LatitudeTechnoLabs Official Notice'}
                          </h3>

                          {/* Body HTML */}
                          <div
                            className="mt-2.5 text-xs text-slate-600 leading-relaxed space-y-1.5 prose prose-xs max-w-none"
                            dangerouslySetInnerHTML={{
                              __html: ann.announcement || '<p>No additional details provided.</p>',
                            }}
                          />
                        </div>

                        {/* Footer Info */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-medium text-slate-500">LatitudeTechnoLabs Human Resources</span>
                          {ann.date_end && (
                            <span>Valid until: {ann.date_end}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center text-slate-400 text-xs">
                    No active company notices currently published.
                  </div>
                )}
              </div>
            )}

            {/* 3. Office Polls & Democratic Workplace Governance */}
            {activeFilter === 'polls' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Vote size={16} className="text-orange-600" />
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                    Democratic Office Polls &amp; Voting
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Active Poll Card Component */}
                  <div className="lg:col-span-6">
                    <CompanyPollsCard poll={poll} />
                  </div>

                  {/* Voting Participation Summary Card */}
                  <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F28C28] animate-pulse"></span>
                        <h3 className="text-xs font-bold text-slate-900 tracking-tight uppercase">
                          Poll Summary &amp; Live Graph
                        </h3>
                      </div>
                      <span className="text-[11px] font-bold text-slate-600">
                        {poll?.title || 'Active Office Poll'}
                      </span>
                    </div>

                    {/* Visual Vote Breakdown Chart */}
                    <div className="space-y-3 my-auto py-2">
                      {Array.isArray(poll?.options) && poll.options.length > 0 ? (
                        poll.options.map((opt) => {
                          const pct = Number(opt.percentage || 0);
                          return (
                            <div key={opt.id || opt.letter} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-5 h-5 rounded-md bg-slate-100 border border-slate-200 text-slate-900 font-black text-[10px] flex items-center justify-center shrink-0">
                                    {opt.letter}
                                  </span>
                                  <span className="font-semibold text-slate-900 truncate">{opt.text}</span>
                                </div>
                                <span className="font-bold text-slate-900 shrink-0 ml-2">
                                  {opt.votes || 0} {opt.votes === 1 ? 'vote' : 'votes'} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0F172A] transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-6 text-center text-xs text-slate-500">
                          No active poll options available to chart.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Open Polls</span>
                        <span className="text-xl font-black text-slate-900">{officePolls.length} Active</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Active Votes</span>
                        <span className="text-xl font-black text-slate-900">{totalVotesCount} Cast</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Polls Archive Table */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight mb-3 flex items-center gap-2">
                    <History size={16} className="text-slate-400" />
                    <span>Office Polls Registry</span>
                  </h3>

                  <div className="divide-y divide-slate-100 text-xs">
                    {officePolls.length > 0 ? (
                      officePolls.map((p) => (
                        <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-slate-900">{p.announcement_reason || 'Office Pulse Poll'}</h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Reference: <strong className="text-slate-800">{p.name || `POLL-${p.id}`}</strong>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-400">
                              {p.date_end ? `Deadline: ${p.date_end}` : 'Active'}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-100">
                              {p.state === 'approved' ? 'Open Ballot' : p.state}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-slate-400 text-xs">
                        No office polls registered.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
