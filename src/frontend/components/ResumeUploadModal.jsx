import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { resumeApi } from '../services/api';

export default function ResumeUploadModal({ isOpen, onClose, onApplyExtractedSkills }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10 MB.');
      return;
    }

    setSelectedFile(file);
    setError(null);

    if (file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const reader = new FileReader();
      reader.onload = (event) => setResumeText(String(event.target?.result || ''));
      reader.readAsText(file);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile && !resumeText.trim()) {
      setError('Upload a PDF/DOCX/TXT resume or paste your resume content below.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await resumeApi.parseAndMatchResume(selectedFile, resumeText);
      if (result) {
        setAnalysisResult(result);
      } else {
        setError('Could not parse resume details. Please try again.');
      }
    } catch (err) {
      console.error('Resume analysis error:', err);
      setError(err?.message || 'An error occurred while parsing your resume.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplySkills = () => {
    if (analysisResult && onApplyExtractedSkills) {
      onApplyExtractedSkills(analysisResult.skills, analysisResult);
    }
    onClose();
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#162030] border border-slate-200 dark:border-[#233147] shadow-2xl overflow-hidden my-8 text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-[#233147] flex items-start justify-between gap-4 bg-slate-50/70 dark:bg-[#131c2e]">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>AI Resume Parser & Career Matcher</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white pt-1">
              Autofill Profile from Resume
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              We extract your resume text, structure it with Gemini AI into your profile fields, and match top alumni mentors.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#1f2d45] transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-sm text-rose-700 dark:text-rose-300 flex items-start space-x-2.5 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-none mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!analysisResult ? (
            <div className="space-y-5">
              {/* File Dropzone */}
              {!selectedFile ? (
                <label className="block relative border-2 border-dashed border-slate-300 dark:border-[#2c3d57] hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl p-6 text-center bg-slate-50 dark:bg-[#0d131f]/70 transition cursor-pointer group">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 mx-auto flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-3">
                    Click to upload your resume
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Supports PDF, DOCX, TXT, or Markdown (max 10 MB)
                  </p>
                </label>
              ) : (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between gap-3">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center flex-none">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatFileSize(selectedFile.size)} • Ready for text extraction
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-white/70 dark:hover:bg-[#162030] transition"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Divider */}
              <div className="flex items-center space-x-3">
                <div className="h-px flex-1 bg-slate-200 dark:bg-[#233147]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Or paste resume text
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-[#233147]" />
              </div>

              {/* Manual Text Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Resume Content / Summary
                </label>
                <textarea
                  rows={6}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume text (education, skills, projects, internships, certifications)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-[#253349] bg-slate-50 dark:bg-[#0d131f] px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition resize-y"
                />
              </div>

              {/* Footer Actions */}
              <div className="pt-2 flex items-center justify-end space-x-3 border-t border-slate-200 dark:border-[#233147]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#2a3950] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2d45] font-semibold text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Extracting & Parsing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Extract & Autofill Profile</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Results Preview */
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center">
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Structured Profile Extracted
                  </span>
                  <div className="flex items-center space-x-2">
                    {analysisResult.aiSource && (
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0d131f] px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-[#253349]">
                        {analysisResult.aiSource}
                      </span>
                    )}
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-[#0d131f] px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                      {analysisResult.readinessScore}% Readiness
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                  {analysisResult.name && (
                    <div className="bg-white dark:bg-[#0d131f] px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#253349]">
                      <span className="text-slate-400 block text-xs uppercase font-semibold">Name</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{analysisResult.name}</span>
                    </div>
                  )}
                  {analysisResult.targetRole && (
                    <div className="bg-white dark:bg-[#0d131f] px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#253349]">
                      <span className="text-slate-400 block text-xs uppercase font-semibold">Target Role</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{analysisResult.targetRole}</span>
                    </div>
                  )}
                  {analysisResult.major && (
                    <div className="bg-white dark:bg-[#0d131f] px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#253349]">
                      <span className="text-slate-400 block text-xs uppercase font-semibold">Degree / Major</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{analysisResult.major}</span>
                    </div>
                  )}
                  {analysisResult.university && (
                    <div className="bg-white dark:bg-[#0d131f] px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#253349]">
                      <span className="text-slate-400 block text-xs uppercase font-semibold">College / University</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{analysisResult.university}</span>
                    </div>
                  )}
                </div>

                {analysisResult.summary && (
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {analysisResult.summary}
                  </p>
                )}

                {analysisResult.skills && analysisResult.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {analysisResult.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0d131f] border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Ranked Alumni Matches */}
              {analysisResult.matches && analysisResult.matches.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center">
                    <UserCheck className="w-4 h-4 mr-1.5 text-emerald-500" />
                    Top Alumni Mentor Matches
                  </h3>

                  <div className="space-y-2.5">
                    {analysisResult.matches.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0d131f] border border-slate-200 dark:border-[#253349] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-semibold text-slate-900 dark:text-white text-sm">{m.name}</h4>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {m.matchScore || m.matchPercentage || 90}% Match
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          {m.role} @ {m.company}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {m.reason || m.matchReason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="pt-4 border-t border-slate-200 dark:border-[#233147] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAnalysisResult(null)}
                  className="text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium"
                >
                  Upload Another Resume
                </button>

                <button
                  type="button"
                  onClick={handleApplySkills}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition flex items-center space-x-2"
                >
                  <span>Apply to Profile & Save</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
