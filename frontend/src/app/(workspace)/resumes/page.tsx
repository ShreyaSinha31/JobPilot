"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { apiRequest, ApiError, getApiFileUrl } from "@/lib/api";
import { formatDate, formatFileSize } from "@/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import type { ResumeSummary } from "@/types";

export default function ResumesPage() {
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [versionGroupId, setVersionGroupId] = useState<string | null>(null);
  const [resumeName, setResumeName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDefault, setIsDefault] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ResumeSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadResumes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest<{ success: boolean; resumes: ResumeSummary[] }>(
        "/api/resumes"
      );
      setResumes(data.resumes);
    } catch {
      setError("Failed to load resumes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{ success: boolean; resumes: ResumeSummary[] }>("/api/resumes")
      .then((data) => {
        if (!active) return;
        setError("");
        setResumes(data.resumes);
      })
      .catch(() => {
        if (active) setError("Failed to load resumes.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openUploadModal = (groupResume?: ResumeSummary) => {
    setError("");
    setFile(null);
    if (groupResume) {
      setVersionGroupId(groupResume.versionGroupId);
      setResumeName(groupResume.name);
      setIsDefault(groupResume.isDefault);
    } else {
      setVersionGroupId(null);
      setResumeName("");
      setIsDefault(resumes.length === 0);
    }
    setUploadOpen(true);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a PDF file.");
      return;
    }
    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF resumes are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Maximum allowed file size is 5 MB.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (resumeName.trim()) formData.append("name", resumeName.trim());
      formData.append("isDefault", String(isDefault));
      if (versionGroupId) formData.append("versionGroupId", versionGroupId);

      const res = await apiRequest<{
        success: boolean;
        message: string;
      }>("/api/resumes", {
        method: "POST",
        body: formData,
        isFormData: true,
      });

      setSuccess(res.message);
      setUploadOpen(false);
      void loadResumes();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSetDefault = async (resume: ResumeSummary) => {
    try {
      await apiRequest(`/api/resumes/${resume.id}`, {
        method: "PATCH",
        body: { isDefault: true },
      });
      setSuccess(`"${resume.name}" (v${resume.version}) set as default.`);
      void loadResumes();
    } catch {
      setError("Could not update default resume.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/resumes/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      setSuccess("Resume deleted from private storage.");
      void loadResumes();
    } catch {
      setError("Could not delete resume.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Resumes"
        description="Store private PDF resumes, manage versions, and track which version was sent to each role."
        actions={
          <button
            type="button"
            onClick={() => openUploadModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
          >
            <Plus size={16} />
            Upload Resume
          </button>
        }
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#DCE3EB] bg-white px-4 py-2.5 text-xs text-[#526174]">
        <Lock size={14} className="text-[#3F6F68] mt-0.5 shrink-0" />
        <span>
          Resumes are stored privately outside the public web root, validated as
          real PDFs (max 5 MB), and served only after session ownership
          verification. S3/Supabase Storage can be plugged in for cloud deployments.
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg border border-[#B8D8D2] bg-[#E8EFED] px-4 py-2.5 text-sm text-[#244742]">
          {success}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB] p-8 text-center text-sm text-[#8793A3]">
          Loading resumes...
        </div>
      ) : resumes.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB]">
          <EmptyState
            icon={FileText}
            title="No resumes uploaded yet"
            description="Upload your first PDF resume so you can attach specific versions to each job application."
            action={
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white cursor-pointer"
              >
                <Upload size={15} /> Upload PDF
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {resumes.map((r) => (
            <article
              key={r.id}
              className="bg-white rounded-xl border border-[#DCE3EB] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EFED] text-[#3F6F68] flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F7F8FA] border border-[#DCE3EB] text-[#526174]">
                      v{r.version}
                    </span>
                    {r.isDefault && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#E8EFED] border border-[#C2D6D1] text-[#2B524C]">
                        Default
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-[#172B4D] mt-3 truncate">
                  {r.name}
                </h3>
                <p className="text-xs text-[#8793A3] truncate mt-0.5">
                  {r.originalFilename}
                </p>

                <div className="flex items-center justify-between text-xs text-[#526174] mt-3 pt-3 border-t border-[#EDF1F5]">
                  <span>{formatFileSize(r.fileSizeBytes)}</span>
                  <span>
                    {r._count?.applications ?? 0} linked{" "}
                    {(r._count?.applications ?? 0) === 1 ? "role" : "roles"}
                  </span>
                </div>
                <p className="text-[11px] text-[#8793A3] mt-1">
                  Uploaded {formatDate(r.createdAt)}
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-[#EDF1F5]">
                <a
                  href={getApiFileUrl(`/api/resumes/${r.id}/download?preview=true`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA]"
                >
                  <ExternalLink size={12} /> Preview
                </a>
                <a
                  href={getApiFileUrl(`/api/resumes/${r.id}/download`)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA]"
                >
                  <Download size={12} /> Download
                </a>
                <button
                  type="button"
                  onClick={() => openUploadModal(r)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE3EB] text-[#3F6F68] hover:bg-[#E8EFED] cursor-pointer"
                >
                  New ver.
                </button>
                {!r.isDefault && (
                  <button
                    type="button"
                    aria-label="Set as default"
                    onClick={() => void handleSetDefault(r)}
                    className="p-1.5 rounded-md text-[#8793A3] hover:text-[#3F6F68] hover:bg-[#E8EFED] cursor-pointer ml-auto"
                    title="Set as default"
                  >
                    <Star size={14} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Delete resume"
                  onClick={() => setDeleteTarget(r)}
                  className={`p-1.5 rounded-md text-[#8793A3] hover:text-red-600 hover:bg-red-50 cursor-pointer ${
                    r.isDefault ? "ml-auto" : ""
                  }`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={versionGroupId ? "Upload new resume version" : "Upload PDF resume"}
        description="PDF only, up to 5 MB."
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Display name
            </label>
            <input
              type="text"
              placeholder="e.g. Software Engineer Resume — Backend"
              value={resumeName}
              onChange={(e) => setResumeName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              PDF file *
            </label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-[#526174] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#DCE3EB] file:text-xs file:font-medium file:bg-[#F7F8FA] file:text-[#172B4D] hover:file:bg-[#E8EFED]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#526174]">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded border-[#DCE3EB] accent-[#3F6F68]"
            />
            Set as default resume
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-3.5 py-2 text-sm rounded-lg border border-[#DCE3EB] text-[#172B4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white disabled:opacity-60 cursor-pointer"
            >
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete resume"
        description={`Permanently delete "${deleteTarget?.name}" (v${deleteTarget?.version})? Applications linked to this resume will be kept without a resume link.`}
      />
    </div>
  );
}
