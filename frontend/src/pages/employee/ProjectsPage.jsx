// src/pages/employee/ProjectsPage.jsx
// Dedicated Company Projects catalog matching Odoo Kanban mockup with direct Timesheet links

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { getStoredSession } from '../../services/authService';
import { callOdooKw } from '../../services/api/apiSlice';
import CreateProjectModal from '../../components/employee/CreateProjectModal';
import {
  FolderKanban,
  Search,
  Filter,
  ListFilter,
  Star,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
} from 'lucide-react';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const user = getStoredSession();
  const canCreateProject = ['project_manager', 'team_lead'].includes(user?.role);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [projects, setProjects] = useState([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [sortByMode, setSortByMode] = useState('name'); // 'name' | 'timesheets'
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Live fetch projects dynamically from Odoo 14 backend project.project
  const fetchProjects = async () => {
    try {
      const records = await callOdooKw('project.project', 'search_read', [[]], {
        fields: ['id', 'name', 'timesheet_ids'],
        order: 'name asc',
      });
      if (Array.isArray(records)) {
        const colors = [
          'border-l-orange-500',
        ];
        setProjects(
          records.map((p, idx) => ({
            id: p.id,
            name: p.name,
            timesheetsCount: Array.isArray(p.timesheet_ids) ? p.timesheet_ids.length : 0,
            isFavorite: false,
            color: colors[idx % colors.length],
          }))
        );
      }
    } catch (e) {
      console.warn('Failed to fetch projects from Odoo backend:', e);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const toggleFavorite = (id, e) => {
    e.stopPropagation();
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isFavorite: !p.isFavorite } : p))
    );
  };

  const filteredProjects = projects
    .filter((p) => {
      if (onlyFavorites && !p.isFavorite) return false;
      if (filterTag && !p.name.toLowerCase().includes(filterTag.toLowerCase())) {
        return false;
      }
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortByMode === 'timesheets') return (b.timesheetsCount || 0) - (a.timesheetsCount || 0);
      return (a.name || '').localeCompare(b.name || '');
    });

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProjects = filteredProjects.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800">
      {/* 1. Sidebar */}
      <Sidebar activeTab="projects" />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-5 md:p-6 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto space-y-4">
            {/* Top Bar: Title & Search Filter Ribbon matching Odoo Mockup */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FDF1E6] p-4 sm:px-5 sm:py-4 rounded-3xl border border-[#F5D5B8] shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                  <FolderKanban size={18} />
                </div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                  Projects
                </h1>
              </div>

              {/* Search & Filter Control Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search Input with Tag Box */}
                <div className="flex items-center rounded-xl border border-slate-200 bg-[#F3F4F6] px-2 py-1 shadow-2xs text-xs">
                  <div className="flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 font-bold text-[10px] px-2 py-0.5 rounded-lg mr-1.5">
                    <span>Project</span>
                  </div>
                  {filterTag && (
                    <span className="flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-semibold px-2 py-0.5 rounded-md mr-1.5">
                      <span>{filterTag}</span>
                      <button
                        type="button"
                        onClick={() => setFilterTag('')}
                        className="hover:text-orange-900 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects..."
                    className="bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-none w-36 sm:w-48"
                  />
                  <Search size={14} className="text-slate-400 ml-1" />
                </div>

                {/* Filters / Group By / Favorites buttons */}
                <div className="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setFilterTag(filterTag ? '' : 'omega')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                      filterTag === 'omega'
                        ? 'bg-orange-50 text-orange-700 border-orange-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Filter size={12} />
                    <span>Filters</span>
                  </button>

                  {canCreateProject && (
                    <button
                      type="button"
                      onClick={() => setIsCreateOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-xs transition-all cursor-pointer ml-1"
                    >
                      <Plus size={14} strokeWidth={2.5} />
                      <span>New Project</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSortByMode((prev) => (prev === 'name' ? 'timesheets' : 'name'))}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                      sortByMode === 'timesheets'
                        ? 'bg-orange-50 text-orange-700 border-orange-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ListFilter size={12} />
                    <span>{sortByMode === 'timesheets' ? 'Most Logged' : 'Group By'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOnlyFavorites((prev) => !prev);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                      onlyFavorites
                        ? 'bg-orange-50 text-orange-800 border-orange-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Star size={12} className="text-orange-500 fill-orange-400" />
                    <span>Favorites</span>
                  </button>
                </div>

                {/* Pagination count pill */}
                <div className="flex items-center gap-1 pl-1 text-[11px] font-semibold text-slate-500">
                  <span>
                    {filteredProjects.length === 0
                      ? '0'
                      : `${(safePage - 1) * pageSize + 1}-${Math.min(safePage * pageSize, filteredProjects.length)}`}{' '}
                    / {filteredProjects.length}
                  </span>
                  <div className="flex items-center gap-0.5 ml-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Kanban / Cards Grid Matching Odoo Mockup */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredProjects.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center col-span-full shadow-2xs">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 mx-auto flex items-center justify-center mb-3 border border-slate-200">
                    <FolderKanban size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">No Projects Found</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto mb-4">
                    No company projects found in backend database. When projects are created, they will dynamically appear here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Create New Project</span>
                  </button>
                </div>
              ) : (
                paginatedProjects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => navigate(`/timesheets?project=${encodeURIComponent(project.name)}`)}
                    className={`bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md hover:border-orange-300 transition-all cursor-pointer flex flex-col justify-between min-h-[140px] group border-l-4 ${project.color}`}
                  >
                    {/* Top: Star Favorite + Project Title */}
                    <div>
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(project.id, e)}
                          className="text-slate-300 hover:text-orange-500 transition-colors mt-0.5 cursor-pointer"
                        >
                          <Star
                            size={16}
                            className={
                              project.isFavorite
                                ? 'text-orange-400 fill-orange-400'
                                : 'text-slate-300 hover:text-orange-400'
                            }
                          />
                        </button>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-orange-700 transition-colors leading-tight">
                          {project.name}
                        </h3>
                      </div>
                    </div>

                    {/* Bottom: Only Timesheet Count */}
                    <div className="pt-4 border-t border-slate-100 flex items-center mt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold">
                        <Clock size={13} />
                        <span>
                          {project.timesheetsCount} {project.timesheetsCount === 1 ? 'Timesheet' : 'Timesheets'}
                        </span>
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Create Project Modal */}
      {canCreateProject && (
        <CreateProjectModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onProjectCreated={fetchProjects}
        />
      )}
    </div>
  );
}
