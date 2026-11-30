// src/pages/employee/PerformancePage.jsx
// Enterprise Performance Management System (PMS) Employee Portal
// Clean title overview with highlighted deadline; opens full appraisal form on "Edit Form" click.

import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { getStoredSession } from '../../services/authService';
import { callOdooKw } from '../../services/api/apiSlice';
import {
  Award,
  Clock,
  Edit3,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import QuarterlyReviewStudio from '../../components/pms/QuarterlyReviewStudio';

export default function PerformancePage() {
  const user = getStoredSession() || {};
  const userEmpId = user.employee_id || user.id || 3;

  const [reviews, setReviews] = useState([]);
  const [teamPendingReviews, setTeamPendingReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const isManagerRole = ['project_manager', 'team_lead', 'cto', 'super_admin'].includes(user?.role);

  // Load personal reviews + team reviews awaiting manager submission
  const loadEmployeeReviews = async () => {
    setIsLoading(true);
    try {
      const fields = [
        'id',
        'name',
        'designation',
        'department',
        'location',
        'quarter_name',
        'quarter_start_date',
        'quarter_end_date',
        'state',
        'create_quarter_date',
        'mail_send_date',
        'submit_date',
        'complete_date',
        'final_rating',
        'total_manager_rating',
        'manager_id',
      ];

      const [res, mgrRes] = await Promise.all([
        callOdooKw('quarterly.review', 'search_read', [[['name', '=', userEmpId]]], {
          fields,
          order: 'id desc',
        }),
        callOdooKw(
          'quarterly.review',
          'search_read',
          [
            isManagerRole
              ? [['state', '=', 'submit'], ['name', '!=', userEmpId]]
              : [['manager_id', 'in', [userEmpId]], ['state', '=', 'submit'], ['name', '!=', userEmpId]],
          ],
          { fields, order: 'id desc' }
        ).catch(() => []),
      ]);

      if (Array.isArray(res) && res.length > 0) {
        setReviews(res);
        const active =
          res.find((r) => ['sent', 'submit', 'submit_manager', 'draft'].includes(r.state)) ||
          res[0];
        setSelectedReviewId((prev) => prev || active.id);
      } else {
        setReviews([]);
        setSelectedReviewId(null);
      }
      setTeamPendingReviews(Array.isArray(mgrRes) ? mgrRes : []);
    } catch (err) {
      console.warn('Failed to load employee quarterly reviews:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEmployeeReviews();
  }, [userEmpId]);

  const allVisibleReviews = [...reviews, ...teamPendingReviews];
  const activeReview =
    allVisibleReviews.find((r) => r.id === selectedReviewId) || reviews[0] || teamPendingReviews[0] || null;

  const quarterLabel = (quarter_name) => {
    if (quarter_name === '1') return '1st Quarter';
    if (quarter_name === '2') return '2nd Quarter';
    if (quarter_name === '3') return '3rd Quarter';
    if (quarter_name === '4') return '4th Quarter';
    return 'Quarterly Review';
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex text-slate-800 font-sans antialiased">
      <Sidebar activeTab="performance" />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6 overflow-y-auto">
          {/* Top Page Header (HR Admin uniform styling) */}
          <div className="bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFEDD5]/50 rounded-3xl p-6 sm:p-7 text-slate-900 border border-orange-200/80 shadow-xs relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-2xs border border-slate-200 flex items-center justify-center font-bold text-orange-600 shrink-0">
                <Award size={24} />
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Performance Appraisals
              </h1>
            </div>
          </div>

          {/* MAIN PMS WORKSPACE */}
          {isLoading ? (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-20 text-center shadow-2xs">
              <div className="w-9 h-9 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-700">Loading appraisal records from Odoo...</p>
            </div>
          ) : activeReview ? (
            !isFormOpen ? (
              <div className="space-y-6">
              {/* 1. INITIAL TITLE CARD VIEW (Shows title, highlighted deadline, and Edit Form button only) */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6 animate-in fade-in duration-150">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white text-slate-900 border border-[#FED7AA] flex items-center justify-center font-bold shrink-0 shadow-2xs">
                    <Award size={32} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-xs font-mono font-bold text-slate-900 bg-white px-2.5 py-0.5 rounded-lg border border-slate-300 shadow-2xs">
                        #PMS-{activeReview.id}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                        {quarterLabel(activeReview.quarter_name)} Performance Review
                        {Array.isArray(activeReview.name) ? ` — ${activeReview.name[1]}` : ''}
                      </h2>
                    </div>

                    {/* Highlighted Deadline & Dynamic Review Phase Badge */}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 font-black text-xs shadow-2xs">
                        <Clock size={13} className="text-orange-800" />
                        <span>Deadline: {activeReview.quarter_end_date || '2026-12-31'}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/85 text-slate-900 border border-slate-300 font-bold text-xs">
                        <span>{activeReview.department?.[1] || activeReview.department || 'Engineering & Cloud'}</span>
                      </span>

                      {activeReview.state === 'submit' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-orange-50 text-orange-800 border border-orange-200 font-bold text-xs shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                          <span>Under Manager Review</span>
                        </span>
                      )}
                      {activeReview.state === 'submit_manager' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 font-bold text-xs shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                          <span>Under HR Review</span>
                        </span>
                      )}
                      {activeReview.state === 'done' && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-orange-50 text-orange-800 border border-orange-200 font-bold text-xs shadow-2xs">
                          <CheckCircle2 size={13} className="text-orange-600" />
                          <span>Review Completed</span>
                        </span>
                      )}
                      {(activeReview.state === 'draft' || activeReview.state === 'sent') && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs">
                          <span>Draft In Progress</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Edit Form or View Form Button based on review stage */}
                <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex-1 sm:flex-initial"
                  >
                    {activeReview.state === 'submit' && (isManagerRole || (Array.isArray(activeReview.manager_id) && activeReview.manager_id.includes(userEmpId))) ? (
                      <>
                        <Edit3 size={16} />
                        <span>Review &amp; Submit (Manager)</span>
                      </>
                    ) : activeReview.state === 'submit' || activeReview.state === 'submit_manager' || activeReview.state === 'done' ? (
                      <>
                        <Eye size={16} />
                        <span>View Form</span>
                      </>
                    ) : (
                      <>
                        <Edit3 size={16} />
                        <span>Edit Form</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Team PMS Reviews Awaiting Manager Submission */}
              {teamPendingReviews.length > 0 && (
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-900">
                      Team PMS Forms Pending Manager Submission ({teamPendingReviews.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {teamPendingReviews.map((rev) => {
                      const empName = Array.isArray(rev.name) ? rev.name[1] : 'Employee';
                      const deptName = Array.isArray(rev.department) ? rev.department[1] : rev.department || 'Team';
                      return (
                        <div
                          key={rev.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{empName}</div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {quarterLabel(rev.quarter_name)} • {deptName}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReviewId(rev.id);
                              setIsFormOpen(true);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                          >
                            Review &amp; Submit
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              </div>
            ) : (
              /* 2. FULL APPRAISAL FORM (Opened on Edit Form click - contains Submit button) */
              <div className="animate-in fade-in duration-150">
                <QuarterlyReviewStudio
                  reviewId={activeReview.id}
                  inline={true}
                  onCloseForm={() => setIsFormOpen(false)}
                  currentUser={user}
                  onSuccess={loadEmployeeReviews}
                />
              </div>
            )
          ) : (
            /* Clean Empty State */
            <div className="bg-white rounded-3xl border border-slate-200/90 p-16 text-center shadow-2xs flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center mb-3.5 shadow-2xs">
                <Award size={26} />
              </div>
              <h3 className="text-base font-black text-slate-900">No Active Appraisal Review Found</h3>
              <p className="text-xs text-slate-600 font-medium mt-1 max-w-sm mx-auto leading-relaxed">
                There are currently no performance evaluations or appraisal forms assigned to your profile in Odoo. Review cycles will appear here when HR dispatches them.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
