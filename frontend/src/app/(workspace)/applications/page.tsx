"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  BriefcaseBusiness,
  Columns3,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  SOURCE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { formatShortDate } from "@/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import { ApplicationStatusBadge } from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ApplicationFormModal from "@/components/applications/ApplicationFormModal";
import type {
  ApplicationSource,
  ApplicationStatus,
  JobApplication,
} from "@/types";

type ViewMode = "table" | "kanban";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<ViewMode>("table");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [sourceFilter, setSourceFilter] = useState<ApplicationSource | "">("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [sortBy, setSortBy] = useState<
    "createdAt" | "appliedDate" | "companyName" | "status"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<JobApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<ApplicationStatus | null>(
    null
  );

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (sourceFilter) params.set("source", sourceFilter);
      if (companyFilter.trim()) params.set("company", companyFilter.trim());
      if (dateFrom) params.set("dateFrom", dateFrom);
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      params.set("page", view === "kanban" ? "1" : String(page));
      params.set("limit", view === "kanban" ? "200" : "20");

      const data = await apiRequest<{
        success: boolean;
        applications: JobApplication[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/api/applications?${params.toString()}`);

      setApplications(data.applications);
      setTotalPages(data.pagination.totalPages);
      setTotalCount(data.pagination.total);
    } catch {
      setError("Could not load applications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter, companyFilter, dateFrom, sortBy, sortOrder, page, view]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadApplications();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadApplications]);

  const handleStatusChange = async (
    appId: string,
    newStatus: ApplicationStatus
  ) => {
    const previous = applications;
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
    );
    try {
      const res = await apiRequest<{
        success: boolean;
        application: JobApplication;
      }>(`/api/applications/${appId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
      });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? res.application : a))
      );
    } catch {
      setApplications(previous);
      setError("Failed to update status. Please try again.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/applications/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setDeleteTarget(null);
      void loadApplications();
    } catch {
      setError("Failed to delete application.");
    } finally {
      setDeleting(false);
    }
  };

  const toggleSort = (
    column: "createdAt" | "appliedDate" | "companyName" | "status"
  ) => {
    if (sortBy === column) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder(column === "companyName" ? "asc" : "desc");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setSourceFilter("");
    setCompanyFilter("");
    setDateFrom("");
    setPage(1);
  };

  const hasFilters = Boolean(
    search || statusFilter || sourceFilter || companyFilter || dateFrom
  );

  return (
    <div>
      <PageHeader
        title="My Applications"
        description={`${totalCount} ${totalCount === 1 ? "application" : "applications"} tracked across your pipeline.`}
        actions={
          <>
            <div className="inline-flex rounded-lg border border-[#DCE3EB] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setView("table")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  view === "table"
                    ? "bg-[#E8EFED] text-[#2B524C]"
                    : "text-[#526174] hover:text-[#172B4D]"
                }`}
              >
                <Table2 size={14} />
                Table
              </button>
              <button
                type="button"
                onClick={() => setView("kanban")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  view === "kanban"
                    ? "bg-[#E8EFED] text-[#2B524C]"
                    : "text-[#526174] hover:text-[#172B4D]"
                }`}
              >
                <Columns3 size={14} />
                Kanban
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
            >
              <Plus size={16} />
              Add Application
            </button>
          </>
        }
      />

      {/* Filter toolbar */}
      <div className="bg-white rounded-xl border border-[#DCE3EB] p-3.5 mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8793A3]"
          />
          <input
            type="text"
            placeholder="Search company, role, location, recruiter..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[#DCE3EB] bg-[#F7F8FA] focus:bg-white outline-none focus:border-[#3F6F68]"
          />
        </div>

        <input
          type="text"
          placeholder="Company"
          value={companyFilter}
          onChange={(e) => {
            setCompanyFilter(e.target.value);
            setPage(1);
          }}
          className="w-32 px-2.5 py-1.5 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as ApplicationStatus | "");
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] outline-none focus:border-[#3F6F68]"
        >
          <option value="">All statuses</option>
          {APPLICATION_STATUS_ORDER.map((st) => (
            <option key={st} value={st}>
              {APPLICATION_STATUS_META[st].label}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value as ApplicationSource | "");
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] outline-none focus:border-[#3F6F68]"
        >
          <option value="">All sources</option>
          {Object.entries(SOURCE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <input
          type="date"
          title="Applied on or after"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] outline-none focus:border-[#3F6F68]"
        />

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[#3F6F68] hover:text-[#315A54] px-2 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB] p-8 text-center text-sm text-[#8793A3]">
          Loading applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB]">
          <EmptyState
            icon={BriefcaseBusiness}
            title={hasFilters ? "No matching applications" : "No applications yet"}
            description={
              hasFilters
                ? "Try adjusting your search or filter criteria."
                : "Add your first job application to track it across every interview stage."
            }
            action={
              !hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingApp(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
                >
                  <Plus size={15} />
                  Add Application
                </button>
              ) : undefined
            }
          />
        </div>
      ) : view === "table" ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#DCE3EB] bg-[#F7F8FA] text-left text-xs font-medium text-[#526174]">
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("companyName")}
                      className="inline-flex items-center gap-1 hover:text-[#172B4D] cursor-pointer"
                    >
                      Company <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="px-3 py-3">Position</th>
                  <th className="px-3 py-3 hidden md:table-cell">Location</th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("appliedDate")}
                      className="inline-flex items-center gap-1 hover:text-[#172B4D] cursor-pointer"
                    >
                      Applied <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-[#172B4D] cursor-pointer"
                    >
                      Status <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="px-3 py-3 hidden lg:table-cell">Source</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F5]">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-[#F7F8FA]/70 transition group"
                  >
                    <td className="px-4 py-3 font-medium text-[#172B4D]">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/applications/${app.id}`}
                          className="hover:text-[#3F6F68]"
                        >
                          {app.companyName}
                        </Link>
                        {app.jobUrl && (
                          <a
                            href={app.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open job posting"
                            className="text-[#8793A3] hover:text-[#3F6F68]"
                          >
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#526174]">
                      <p className="truncate max-w-[220px]">{app.jobTitle}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#526174] hidden md:table-cell">
                      {app.location || WORK_MODE_LABELS[app.workMode]}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#8793A3] whitespace-nowrap">
                      {formatShortDate(app.appliedDate || app.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`Change status for ${app.companyName}`}
                        value={app.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            app.id,
                            e.target.value as ApplicationStatus
                          )
                        }
                        className="text-xs rounded-md border border-transparent hover:border-[#DCE3EB] bg-transparent py-1 pr-1 focus:border-[#3F6F68] focus:bg-white outline-none cursor-pointer text-[#172B4D]"
                      >
                        {APPLICATION_STATUS_ORDER.map((st) => (
                          <option key={st} value={st}>
                            {APPLICATION_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-0.5 pointer-events-none hidden">
                        <ApplicationStatusBadge status={app.status} />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#526174] hidden lg:table-cell">
                      {SOURCE_LABELS[app.source]}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/applications/${app.id}`}
                          aria-label="View details"
                          className="p-1.5 rounded-md text-[#8793A3] hover:text-[#172B4D] hover:bg-[#EDF1F5]"
                        >
                          <Eye size={15} />
                        </Link>
                        <button
                          type="button"
                          aria-label="Edit application"
                          onClick={() => {
                            setEditingApp(app);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-md text-[#8793A3] hover:text-[#172B4D] hover:bg-[#EDF1F5] cursor-pointer"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete application"
                          onClick={() => setDeleteTarget(app)}
                          className="p-1.5 rounded-md text-[#8793A3] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#DCE3EB] text-xs text-[#526174]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 rounded-md border border-[#DCE3EB] disabled:opacity-40 hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-md border border-[#DCE3EB] disabled:opacity-40 hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Kanban View */
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3.5 min-w-max items-start">
            {APPLICATION_STATUS_ORDER.map((status) => {
              const meta = APPLICATION_STATUS_META[status];
              const columnApps = applications.filter((a) => a.status === status);
              const isDropTarget = dragOverStatus === status;
              return (
                <div
                  key={status}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStatus(status);
                  }}
                  onDragLeave={() => {
                    if (dragOverStatus === status) setDragOverStatus(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStatus(null);
                    const id = e.dataTransfer.getData("text/plain") || draggedId;
                    if (id) {
                      const moved = applications.find((a) => a.id === id);
                      if (moved && moved.status !== status) {
                        void handleStatusChange(id, status);
                      }
                    }
                    setDraggedId(null);
                  }}
                  className={`w-64 shrink-0 rounded-xl border transition p-2.5 ${
                    isDropTarget
                      ? "bg-[#E8EFED]/60 border-[#3F6F68]"
                      : "bg-[#F0F2F5]/80 border-[#DCE3EB]"
                  }`}
                >
                  <div className="flex items-center justify-between px-1.5 py-1 mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      <h3 className="text-xs font-semibold text-[#172B4D]">
                        {meta.label}
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-[#526174] bg-white border border-[#DCE3EB] rounded px-1.5 py-0.5">
                      {columnApps.length}
                    </span>
                  </div>

                  <div className="space-y-2 min-h-[120px]">
                    {columnApps.map((app) => (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedId(app.id);
                          e.dataTransfer.setData("text/plain", app.id);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverStatus(null);
                        }}
                        className={`bg-white rounded-lg border border-[#DCE3EB] p-3 cursor-grab active:cursor-grabbing hover:border-[#3F6F68]/60 transition ${
                          draggedId === app.id ? "opacity-50" : ""
                        }`}
                      >
                        <Link
                          href={`/applications/${app.id}`}
                          className="text-sm font-semibold text-[#172B4D] hover:text-[#3F6F68] block truncate"
                        >
                          {app.companyName}
                        </Link>
                        <p className="text-xs text-[#526174] truncate mt-0.5">
                          {app.jobTitle}
                        </p>
                        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#EDF1F5] text-[11px] text-[#8793A3]">
                          <span>{SOURCE_LABELS[app.source]}</span>
                          <span>{formatShortDate(app.appliedDate || app.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ApplicationFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingApp}
        onSaved={() => void loadApplications()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete application"
        description={`Are you sure you want to delete your application to ${deleteTarget?.companyName} (${deleteTarget?.jobTitle})? Linked interviews and status history will also be removed.`}
      />
    </div>
  );
}
