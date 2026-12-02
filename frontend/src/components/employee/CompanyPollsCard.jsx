// src/components/employee/CompanyPollsCard.jsx
// Clean Office Pulse Poll (Zero mock/demo data, real-time sync with Odoo hr.announcement)

import React, { useState, useEffect } from 'react';
import { Vote, Check, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSubmitPollVoteMutation } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';

export default function CompanyPollsCard({ poll = {} }) {
  const sessionUser = getStoredSession() || {};
  const userId = sessionUser.employee_id || sessionUser.id || 'default';

  const [submitVote, { isLoading }] = useSubmitPollVoteMutation();
  const [selectedOpt, setSelectedOpt] = useState(poll?.userVotedId || null);

  useEffect(() => {
    if (poll?.userVotedId) {
      setSelectedOpt(poll.userVotedId);
    }
  }, [poll?.userVotedId]);

  const options = poll?.options || [];
  const hasOptions = options.length > 0;
  const hasVoted = Boolean(poll?.userVotedId);

  // If no poll or no options, render clean empty state (NO DEMO DATA)
  if (!poll || !poll.title || !hasOptions) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs text-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
          <Vote size={18} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900">No Active Office Polls</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            There are no open polls right now. Check back later when HR publishes new team questions.
          </p>
        </div>
      </div>
    );
  }

  const votedOptObj = options.find((o) => o.id === poll.userVotedId);
  const selectedOptObj = options.find((o) => o.id === selectedOpt);

  // Calculate deadline remaining
  let deadlineText = '';
  if (poll.date_end) {
    const end = new Date(poll.date_end);
    const now = new Date();
    const diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      deadlineText = `ends in ${diffDays}d`;
    } else if (diffDays === 0) {
      deadlineText = 'ends today';
    } else {
      deadlineText = 'valid';
    }
  }

  const handleVoteSubmit = async () => {
    if (!selectedOpt) {
      toast.error('Please select an option to vote');
      return;
    }
    try {
      await submitVote({
        pollId: poll.id,
        optionId: selectedOpt,
        userId,
      }).unwrap();
      const letter = selectedOptObj?.letter || '';
      toast.success(`Your vote for Option ${letter} has been counted!`);
    } catch (err) {
      toast.error('Failed to submit vote');
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#F28C28] flex items-center justify-center shrink-0">
            <Vote size={16} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 leading-tight">
            Office Pulse Poll
          </h3>
        </div>

        <span
          className={`text-xs font-bold px-2.5 py-0.5 rounded-full shadow-2xs ${
            hasVoted
              ? 'bg-orange-500 text-white'
              : 'bg-white text-orange-800 border border-orange-200'
          }`}
        >
          {hasVoted ? 'Voted' : 'Open Vote'}
        </span>
      </div>

      {/* Poll Topic */}
      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
        <div className="flex items-center gap-1.5 min-w-0 pr-2">
          <Sparkles size={14} className="text-orange-600 shrink-0" />
          <span className="truncate">{poll.title}</span>
        </div>
        {deadlineText && (
          <span className="text-[10px] font-semibold text-slate-400 bg-white/80 px-2 py-0.5 rounded border border-orange-100 shrink-0">
            {deadlineText}
          </span>
        )}
      </div>

      {/* Radio Options List with Prominent A / B Selection */}
      <div className="space-y-2.5">
        {options.map((opt) => {
          const isSelected = selectedOpt === opt.id;
          const isVoted = poll.userVotedId === opt.id;

          return (
            <div
              key={opt.id}
              onClick={() => setSelectedOpt(opt.id)}
              className={`p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden shadow-2xs ${
                isSelected
                  ? 'border-[#F28C28] bg-white ring-2 ring-orange-300'
                  : 'border-orange-200/80 bg-white/90 hover:border-orange-300 hover:bg-white'
              }`}
            >
              {/* Background progress fill if voted or has votes */}
              {(hasVoted || opt.percentage > 0) && (
                <div
                  className="absolute left-0 top-0 bottom-0 bg-orange-100/60 transition-all duration-500 pointer-events-none"
                  style={{ width: `${opt.percentage}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Option Letter Badge (A, B, C...) */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs transition-transform shrink-0 ${
                      isSelected
                        ? 'bg-[#F28C28] text-white shadow-xs scale-105'
                        : 'bg-orange-50 text-orange-800 border border-orange-200'
                    }`}
                  >
                    {opt.letter}
                  </div>

                  <span
                    className={`text-xs truncate ${
                      isSelected ? 'text-slate-900 font-bold' : 'text-slate-700 font-medium'
                    }`}
                  >
                    {opt.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(hasVoted || opt.percentage > 0) && (
                    <span className="font-mono font-bold text-slate-800 text-xs bg-white/90 px-2 py-0.5 rounded border border-orange-100 shadow-2xs">
                      {opt.percentage}%
                    </span>
                  )}

                  {isVoted && (
                    <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[10px]">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}

                  {!hasVoted && (
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'border-[#F28C28] bg-[#F28C28]'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Button: Submit Vote */}
      <button
        type="button"
        onClick={handleVoteSubmit}
        disabled={isLoading || !selectedOpt || (hasVoted && selectedOpt === poll.userVotedId)}
        className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
          !selectedOpt
            ? 'bg-white text-[#0F172A] border border-[#E2E8F0] cursor-not-allowed'
            : hasVoted && selectedOpt === poll.userVotedId
            ? 'bg-[#0F172A] text-white cursor-default'
            : 'bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer'
        }`}
      >
        <Check size={14} />
        <span>
          {isLoading
            ? 'Submitting Ballot...'
            : hasVoted && selectedOpt === poll.userVotedId
            ? `Voted: Option ${votedOptObj?.letter || ''}`
            : hasVoted && selectedOpt !== poll.userVotedId
            ? `Change Vote to Option ${selectedOptObj?.letter || ''}`
            : selectedOpt
            ? `Submit Vote for Option ${selectedOptObj?.letter || ''}`
            : 'Select Option A or B to Vote'}
        </span>
      </button>
    </div>
  );
}
