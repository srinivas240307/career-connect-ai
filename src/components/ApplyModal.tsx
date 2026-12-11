import { FileText, Upload, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Job } from '../types/index';

interface ApplyModalProps {
  job: Job | null;
  onClose: () => void;
  onApplied: (jobId: string) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function ApplyModal({ job, onClose, onApplied }: ApplyModalProps) {
  const { user, setUser } = useAuth();
  const [coverNote, setCoverNote] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!job || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user.resumeName && !selectedFile) {
      setError('Please upload a resume file before submitting your application.');
      return;
    }

    setSubmitting(true);
    try {
      let resumeName: string | undefined;
      let resumeBase64: string | undefined;
      if (selectedFile) {
        resumeName = selectedFile.name;
        resumeBase64 = await readFileAsBase64(selectedFile);
      }

      const res = await api.applyToJob(job.id, {
        coverNote,
        resumeName,
        resumeBase64,
      });
      setUser(res.user);
      onApplied(job.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="apply-modal-title" className="font-display text-lg font-bold text-slate-900">
              Apply for {job.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {job.companyName} · {job.location}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            aria-label="Close application modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-800">Resume Attachment</span>
            {user.resumeName && !selectedFile && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm">
                <div className="flex items-center gap-2 text-blue-900 font-medium truncate">
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">Using profile resume: {user.resumeName}</span>
                </div>
              </div>
            )}

            <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>
                {selectedFile
                  ? `Selected: ${selectedFile.name}`
                  : user.resumeName
                    ? 'Upload a different resume (PDF, DOCX, TXT)'
                    : 'Upload your resume (PDF, DOCX, TXT)'}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="sr-only"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cover-note" className="block text-sm font-medium text-slate-800">
              Cover Note (Optional)
            </label>
            <textarea
              id="cover-note"
              rows={4}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Briefly share why your background fits this role..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
