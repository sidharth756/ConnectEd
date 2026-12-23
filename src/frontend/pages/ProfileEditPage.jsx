import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  Briefcase,
  GraduationCap,
  Code2,
  Globe,
  ShieldCheck,
  Save,
  CheckCircle2,
  Sparkles,
  X,
  Plus,
  Github,
  Linkedin,
  Users,
  Award,
  FolderGit2,
  Building2,
  ExternalLink,
  Check,
  Circle,
  MapPin,
  Bot,
} from 'lucide-react';
import { userApi } from '../services/api';
import ResumeUploadModal from '../components/ResumeUploadModal';

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 dark:border-[#2a3a54] bg-slate-50/80 dark:bg-[#0d131f] px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 focus:border-indigo-500 transition';

const TEXTAREA_CLASS = `${INPUT_CLASS} leading-relaxed resize-y`;

const LABEL_CLASS =
  'block text-xs font-semibold text-slate-600 dark:text-slate-300 tracking-wide';

const CARD_CLASS =
  'rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#233147] shadow-sm p-6 sm:p-7 space-y-6 scroll-mt-6';

function SectionHeader({ icon: Icon, title, description, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/80',
    emerald: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/80',
    amber: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/80',
    sky: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 border-sky-200/80 dark:border-sky-800/80',
  };
  return (
    <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200/80 dark:border-[#233147]">
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-none ${accentMap[accent] || accentMap.indigo}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250';

export default function ProfileEditPage({ user, onProfileUpdated, onOpenAI }) {
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const hydratedRef = useRef(false);

  // Form State
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [headline, setHeadline] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [major, setMajor] = useState('');
  const [graduationYear, setGraduationYear] = useState(2026);
  const [targetRole, setTargetRole] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetIndustry, setTargetIndustry] = useState('');
  const [workModel, setWorkModel] = useState('Hybrid / Flexible');
  const [gpa, setGpa] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [certifications, setCertifications] = useState('');
  const [featuredProject, setFeaturedProject] = useState('');
  const [experienceHistory, setExperienceHistory] = useState('');

  // Skills State
  const [skills, setSkills] = useState([]);
  const [newSkillInput, setNewSkillInput] = useState('');

  // Social Links
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Alumni Mentorship State
  const [isMentor, setIsMentor] = useState(false);
  const [mentorBio, setMentorBio] = useState('');
  const [maxMentees, setMaxMentees] = useState(3);

  useEffect(() => {
    if (!user) return;
    const isDemoAlex = user.id === 'user_101' || user.email === 'alex.johnson@kce.edu';
    setName(user.name || '');
    setUniversity(user.university || (isDemoAlex ? 'Karpagam College of Engineering (KCE)' : ''));
    setHeadline(user.headline || (isDemoAlex ? 'Software Engineer & AI Systems Developer' : ''));
    setSpecialization(user.specialization || (isDemoAlex ? 'Distributed Systems, Machine Learning & Cloud Architectures' : ''));
    setAvatarUrl(user.avatar || user.avatarUrl || '');
    setBio(user.bio || (isDemoAlex ? 'Passionate engineer interested in building scalable software, high-throughput backend services & AI pipelines.' : ''));
    setMajor(user.major || (isDemoAlex ? 'Computer Science & Engineering' : ''));
    setGraduationYear(user.graduationYear || 2026);
    setTargetRole(user.targetRole || (isDemoAlex ? 'Senior AI Engineer' : ''));
    setTargetCompany(user.targetCompany || (isDemoAlex ? 'Google DeepMind' : ''));
    setTargetIndustry(user.targetIndustry || (isDemoAlex ? 'Artificial Intelligence & Enterprise Cloud' : ''));
    setWorkModel(user.workModel || 'Hybrid / Flexible');
    setGpa(user.gpa !== undefined && user.gpa !== null ? String(user.gpa) : (isDemoAlex ? '3.8' : ''));
    setYearsOfExperience(user.yearsOfExperience !== undefined ? Number(user.yearsOfExperience) : (isDemoAlex ? 3 : 0));
    setCertifications(user.certifications || (isDemoAlex ? 'AWS Solutions Architect Associate • TensorFlow Certified Developer' : ''));
    setFeaturedProject(user.featuredProject || (isDemoAlex ? 'Distributed Vector Search & Embedding Engine (C++ & Python)' : ''));
    setExperienceHistory(user.experienceHistory || (isDemoAlex ? 'SWE Intern @ TechCorp (Summer 2025) - Built Real-time Data Streaming Pipeline' : ''));
    setSkills(
      user.skillsList ||
        (Array.isArray(user.skills)
          ? user.skills.map((s) => (typeof s === 'string' ? s : s.name))
          : isDemoAlex
            ? ['Python', 'React', 'SQL', 'System Design', 'Docker']
            : [])
    );
    setGithubUrl(user.githubUrl || (isDemoAlex ? 'https://github.com/alexjohnson' : ''));
    setLinkedinUrl(user.linkedinUrl || (isDemoAlex ? 'https://linkedin.com/in/alexjohnson' : ''));
    setPortfolioUrl(user.portfolioUrl || (isDemoAlex ? 'https://alexjohnson.dev' : ''));
    setIsMentor(Boolean(user.isMentor));
    setMentorBio(user.mentorBio || (isDemoAlex ? 'Glad to guide students on backend architecture, system design, and AI model deployment.' : ''));
    setMaxMentees(user.maxMentees || 3);
    setHasUnsavedChanges(false);
    hydratedRef.current = true;
  }, [user]);

  const isAlumni = user?.role === 'alumni' || user?.role === 'ALUMNI';

  const markDirty = (setter) => (value) => {
    setter(value);
    if (hydratedRef.current) setHasUnsavedChanges(true);
  };

  const completeness = useMemo(() => {
    const checks = [
      { id: 'name', label: 'Full name', done: Boolean(name.trim()), section: 'about' },
      { id: 'university', label: 'College / University', done: Boolean(university.trim()), section: 'about' },
      { id: 'headline', label: 'Headline & Summary', done: Boolean(headline.trim() && bio.trim()), section: 'about' },
      { id: 'major', label: 'Degree & Graduation Year', done: Boolean(major.trim() && graduationYear), section: 'education' },
      { id: 'targetRole', label: 'Target career role', done: Boolean(targetRole.trim()), section: 'education' },
      { id: 'skills', label: 'Technical skills (3+)', done: skills.length >= 3, section: 'skills' },
      { id: 'project', label: 'Project or experience', done: Boolean(featuredProject.trim() || experienceHistory.trim()), section: 'skills' },
      { id: 'links', label: 'GitHub or LinkedIn', done: Boolean(githubUrl.trim() || linkedinUrl.trim()), section: 'links' },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    const percent = Math.round((doneCount / checks.length) * 100);
    return { checks, doneCount, total: checks.length, percent };
  }, [name, university, headline, bio, major, graduationYear, targetRole, skills, featuredProject, experienceHistory, githubUrl, linkedinUrl]);

  const sections = useMemo(
    () => [
      { id: 'about', label: 'About & Identity', icon: User },
      { id: 'education', label: 'Education & Goals', icon: GraduationCap },
      { id: 'skills', label: 'Skills & Highlights', icon: Code2 },
      { id: 'links', label: 'Social & Portfolio', icon: Globe },
      ...(isAlumni ? [{ id: 'mentorship', label: 'Mentorship', icon: Users }] : []),
    ],
    [isAlumni]
  );

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(`profile-section-${sectionId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddSkill = (skillToAdd) => {
    const val = (skillToAdd || newSkillInput).trim();
    if (!val) return;
    if (!skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setSkills((prev) => [...prev, val]);
      setHasUnsavedChanges(true);
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
    setHasUnsavedChanges(true);
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    const payload = {
      name,
      university,
      headline,
      specialization,
      avatarUrl,
      bio,
      major,
      graduationYear: Number(graduationYear),
      targetRole,
      targetCompany,
      targetIndustry,
      workModel,
      gpa: gpa === '' ? null : Number(gpa),
      yearsOfExperience: Number(yearsOfExperience) || 0,
      certifications,
      featuredProject,
      experienceHistory,
      skills,
      githubUrl,
      linkedinUrl,
      portfolioUrl,
      isMentor,
      mentorBio,
      maxMentees: Number(maxMentees) || 3,
    };

    const res = await userApi.updateProfile(payload);
    setSaving(false);

    if (res.success) {
      setHasUnsavedChanges(false);
      setSaveSuccess(true);
      if (onProfileUpdated) onProfileUpdated(res.user);
      setTimeout(() => setSaveSuccess(false), 3500);
    }
  };

  const handleApplyExtractedSkills = async (extractedSkills, parsedResult) => {
    const newSkillsList =
      Array.isArray(extractedSkills) && extractedSkills.length > 0
        ? Array.from(new Set([...skills, ...extractedSkills]))
        : skills;

    let updatedName = name;
    let updatedUniversity = university;
    let updatedBio = bio;
    let updatedTargetRole = targetRole;
    let updatedTargetCompany = targetCompany;
    let updatedTargetIndustry = targetIndustry;
    let updatedMajor = major;
    let updatedGradYear = graduationYear;
    let updatedGpa = gpa;
    let updatedYearsExp = yearsOfExperience;
    let updatedHeadline = headline;
    let updatedSpecialization = specialization;
    let updatedGithub = githubUrl;
    let updatedLinkedin = linkedinUrl;
    let updatedPortfolio = portfolioUrl;
    let updatedCerts = certifications;
    let updatedProj = featuredProject;
    let updatedExp = experienceHistory;

    if (parsedResult) {
      if (parsedResult.name) { setName(parsedResult.name); updatedName = parsedResult.name; }
      if (parsedResult.university) { setUniversity(parsedResult.university); updatedUniversity = parsedResult.university; }
      if (parsedResult.bio || parsedResult.summary) { setBio(parsedResult.bio || parsedResult.summary); updatedBio = parsedResult.bio || parsedResult.summary; }
      if (parsedResult.targetRole) { setTargetRole(parsedResult.targetRole); updatedTargetRole = parsedResult.targetRole; }
      if (parsedResult.targetCompany) { setTargetCompany(parsedResult.targetCompany); updatedTargetCompany = parsedResult.targetCompany; }
      if (parsedResult.targetIndustry) { setTargetIndustry(parsedResult.targetIndustry); updatedTargetIndustry = parsedResult.targetIndustry; }
      if (parsedResult.major) { setMajor(parsedResult.major); updatedMajor = parsedResult.major; }
      if (parsedResult.graduationYear) { setGraduationYear(parsedResult.graduationYear); updatedGradYear = parsedResult.graduationYear; }
      if (parsedResult.gpa) { setGpa(String(parsedResult.gpa)); updatedGpa = String(parsedResult.gpa); }
      if (parsedResult.yearsOfExperience !== undefined && parsedResult.yearsOfExperience !== '') {
        setYearsOfExperience(Number(parsedResult.yearsOfExperience));
        updatedYearsExp = Number(parsedResult.yearsOfExperience);
      }
      if (parsedResult.headline) { setHeadline(parsedResult.headline); updatedHeadline = parsedResult.headline; }
      if (parsedResult.specialization) { setSpecialization(parsedResult.specialization); updatedSpecialization = parsedResult.specialization; }
      if (parsedResult.githubUrl) { setGithubUrl(parsedResult.githubUrl); updatedGithub = parsedResult.githubUrl; }
      if (parsedResult.linkedinUrl) { setLinkedinUrl(parsedResult.linkedinUrl); updatedLinkedin = parsedResult.linkedinUrl; }
      if (parsedResult.portfolioUrl) { setPortfolioUrl(parsedResult.portfolioUrl); updatedPortfolio = parsedResult.portfolioUrl; }
      if (parsedResult.certifications) { setCertifications(parsedResult.certifications); updatedCerts = parsedResult.certifications; }
      if (parsedResult.featuredProject) { setFeaturedProject(parsedResult.featuredProject); updatedProj = parsedResult.featuredProject; }
      if (parsedResult.experienceHistory) { setExperienceHistory(parsedResult.experienceHistory); updatedExp = parsedResult.experienceHistory; }
    }

    setSkills(newSkillsList);

    const autoPayload = {
      name: updatedName,
      university: updatedUniversity,
      headline: updatedHeadline,
      specialization: updatedSpecialization,
      avatarUrl,
      bio: updatedBio,
      major: updatedMajor,
      graduationYear: Number(updatedGradYear),
      gpa: updatedGpa === '' ? null : Number(updatedGpa),
      yearsOfExperience: Number(updatedYearsExp) || 0,
      targetRole: updatedTargetRole,
      targetCompany: updatedTargetCompany,
      targetIndustry: updatedTargetIndustry,
      certifications: updatedCerts,
      featuredProject: updatedProj,
      experienceHistory: updatedExp,
      skills: newSkillsList,
      githubUrl: updatedGithub,
      linkedinUrl: updatedLinkedin,
      portfolioUrl: updatedPortfolio,
    };

    setSaving(true);
    const res = await userApi.updateProfile(autoPayload);
    setSaving(false);

    if (res.success && onProfileUpdated) {
      setHasUnsavedChanges(false);
      onProfileUpdated(res.user);
    }

    setAutofillSuccess(true);
    setTimeout(() => setAutofillSuccess(false), 4500);
  };

  const displayAvatar = avatarUrl || DEFAULT_AVATAR;

  return (
    <div className="p-5 sm:p-7 lg:p-9 max-w-[1380px] w-full mx-auto space-y-6 pb-28">
      {/* AI Resume Upload Modal */}
      <ResumeUploadModal
        isOpen={isResumeModalOpen}
        onClose={() => setIsResumeModalOpen(false)}
        onApplyExtractedSkills={handleApplyExtractedSkills}
      />

      {/* 1. Executive Profile Hero Card */}
      <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#233147] shadow-sm overflow-hidden">
        {/* Clean Accent Banner */}
        <div className="h-24 sm:h-28 bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 dark:from-indigo-700/90 dark:via-indigo-600/80 dark:to-slate-800 relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent_55%)]" />
        </div>

        <div className="px-6 sm:px-8 pb-6 sm:pb-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 -mt-12 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5 min-w-0">
              <div className="relative flex-none">
                <img
                  src={displayAvatar}
                  alt={name || 'Profile avatar'}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-[#131c2e] shadow-lg bg-slate-200 dark:bg-[#0d131f]"
                />
                <span
                  className="absolute bottom-1 right-1 p-1.5 rounded-full bg-emerald-500 text-white border-2 border-white dark:border-[#131c2e] shadow"
                  title="Verified Account"
                >
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.75]" />
                </span>
              </div>

              <div className="space-y-1.5 pb-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                    {name || 'Your Profile'}
                  </h1>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      isAlumni
                        ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                    }`}
                  >
                    {isAlumni ? 'Alumni' : 'Student'}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {headline || 'Add a headline to stand out to alumni mentors'}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {university || 'Add your college / university'}
                  </span>
                  {major && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                      {major} • Class of {graduationYear || 2026}
                    </span>
                  )}
                  {targetRole && (
                    <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-semibold">
                      <Briefcase className="w-3.5 h-3.5" />
                      Goal: {targetRole}{targetCompany ? ` @ ${targetCompany}` : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 flex-none pt-1">
              <button
                type="button"
                onClick={() => setIsResumeModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1a2538] hover:bg-slate-200 dark:hover:bg-[#23324b] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-[#2a3a54] font-semibold text-sm transition inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Import Resume</span>
              </button>

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition inline-flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Profile Strength Bar */}
          <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-[#233147] flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">
                  Profile Strength — {completeness.percent >= 85 ? 'Ready for AI Matching' : completeness.percent >= 50 ? 'Good Progress' : 'Needs Details'}
                </span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                  {completeness.percent}% ({completeness.doneCount}/{completeness.total})
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#0d131f] overflow-hidden border border-slate-200/60 dark:border-[#233147]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completeness.percent >= 85
                      ? 'bg-emerald-500'
                      : completeness.percent >= 50
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                  }`}
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
            </div>

            {completeness.percent < 100 && (
              <div className="flex flex-wrap gap-1.5 md:max-w-md md:justify-end">
                {completeness.checks
                  .filter((c) => !c.done)
                  .slice(0, 3)
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => scrollToSection(c.section)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition"
                    >
                      + Add {c.label}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Feedback Banners */}
          {autofillSuccess && (
            <div className="mt-4 p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-sm font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-none" />
                <span>Resume parsed and saved to your profile! Review all sections below anytime.</span>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-600 text-white flex-none">Synced</span>
            </div>
          )}

          {saveSuccess && (
            <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-sm font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-none" />
                <span>All profile changes saved to your database account.</span>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white flex-none">Saved</span>
            </div>
          )}
        </div>
      </section>

      {/* 2. Section Jump Navigation (All sections stay visible — nothing hidden!) */}
      <nav
        aria-label="Profile sections"
        className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#233147] shadow-sm"
      >
        {sections.map((s) => {
          const Icon = s.icon;
          const isActive = activeSection === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollToSection(s.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition inline-flex items-center gap-2 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1a2538] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 3. Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* Left: All Editable Profile Cards (Always Visible) */}
        <form onSubmit={handleSaveProfile} className="xl:col-span-8 space-y-6">
          {/* Card 1: About & Identity */}
          <section id="profile-section-about" className={CARD_CLASS}>
            <SectionHeader
              icon={User}
              title="About & Identity"
              description="Your core identity, college affiliation, professional headline, and executive bio."
              accent="indigo"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className={LABEL_CLASS}>Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => markDirty(setName)(e.target.value)}
                  placeholder="e.g. Sidharth R K"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>College / University</label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => markDirty(setUniversity)(e.target.value)}
                  placeholder="e.g. Karpagam College of Engineering"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className={LABEL_CLASS}>Professional Headline</label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => markDirty(setHeadline)(e.target.value)}
                  placeholder="e.g. Computer Science Student & Full Stack Developer"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Primary Specialization</label>
                <input
                  type="text"
                  value={specialization}
                  onChange={(e) => markDirty(setSpecialization)(e.target.value)}
                  placeholder="e.g. Full Stack Development, AI & Cloud"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Avatar Image URL</label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => markDirty(setAvatarUrl)(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className={LABEL_CLASS}>Executive Summary / Bio</label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => markDirty(setBio)(e.target.value)}
                  placeholder="Summarize your technical strengths, notable projects, and what kind of mentorship or opportunities you are looking for..."
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </section>

          {/* Card 2: Education & Career Goals */}
          <section id="profile-section-education" className={CARD_CLASS}>
            <SectionHeader
              icon={GraduationCap}
              title="Education & Career Goals"
              description="Academic background and target career direction used to rank alumni mentors and generate your roadmap."
              accent="sky"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2 sm:col-span-2">
                <label className={LABEL_CLASS}>Degree / Major</label>
                <input
                  type="text"
                  value={major}
                  onChange={(e) => markDirty(setMajor)(e.target.value)}
                  placeholder="e.g. B.E. Computer Science & Engineering"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Graduation Year</label>
                <select
                  value={graduationYear}
                  onChange={(e) => markDirty(setGraduationYear)(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {[2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className={LABEL_CLASS}>GPA / CGPA</label>
                  <input
                    type="text"
                    value={gpa}
                    onChange={(e) => markDirty(setGpa)(e.target.value)}
                    placeholder="e.g. 8.5"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="space-y-2">
                  <label className={LABEL_CLASS}>Experience (Yrs)</label>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={yearsOfExperience}
                    onChange={(e) => markDirty(setYearsOfExperience)(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Target Career Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => markDirty(setTargetRole)(e.target.value)}
                  placeholder="e.g. Full Stack Software Engineer"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Target Company</label>
                <input
                  type="text"
                  value={targetCompany}
                  onChange={(e) => markDirty(setTargetCompany)(e.target.value)}
                  placeholder="e.g. Zoho, Google, Stripe"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Target Industry</label>
                <input
                  type="text"
                  value={targetIndustry}
                  onChange={(e) => markDirty(setTargetIndustry)(e.target.value)}
                  placeholder="e.g. AI, Cloud & Enterprise Software"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Preferred Work Model</label>
                <select
                  value={workModel}
                  onChange={(e) => markDirty(setWorkModel)(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="Hybrid / Flexible">Hybrid / Flexible</option>
                  <option value="Remote First">Remote First</option>
                  <option value="On-Site Enterprise">On-Site Enterprise</option>
                </select>
              </div>
            </div>
          </section>

          {/* Card 3: Skills, Projects & Certifications */}
          <section id="profile-section-skills" className={CARD_CLASS}>
            <SectionHeader
              icon={Code2}
              title="Skills, Projects & Credentials"
              description="Showcase your technical stack, top project, certifications, and internships."
              accent="emerald"
            />

            {/* Skills Tag Manager */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className={LABEL_CLASS}>Technical Skills ({skills.length})</label>
                <span className="text-xs text-slate-400">Press Enter or click Add</span>
              </div>

              <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-slate-50/80 dark:bg-[#0d131f] border border-slate-200 dark:border-[#2a3a54] min-h-[76px]">
                {skills.length === 0 ? (
                  <p className="text-sm text-slate-400 my-auto">
                    No skills added yet. Add skills below or import your resume to autofill automatically.
                  </p>
                ) : (
                  skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800/80 text-sm font-medium"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-indigo-400 hover:text-rose-500 transition rounded"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add a skill (e.g. React, Spring Boot, Docker, PostgreSQL)..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => handleAddSkill()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition inline-flex items-center gap-1.5 flex-none shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Multi-line Credential & Project Fields */}
            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Certifications & Honors</span>
                </label>
                <textarea
                  rows={2}
                  value={certifications}
                  onChange={(e) => markDirty(setCertifications)(e.target.value)}
                  placeholder="e.g. AWS Solutions Architect, NPTEL Soft Skill Development, Hackathon Winner"
                  className={TEXTAREA_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <FolderGit2 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Featured Project</span>
                </label>
                <textarea
                  rows={3}
                  value={featuredProject}
                  onChange={(e) => markDirty(setFeaturedProject)(e.target.value)}
                  placeholder="Describe your strongest project, stack used, and outcome or impact..."
                  className={TEXTAREA_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <Briefcase className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Work / Internship Experience</span>
                </label>
                <textarea
                  rows={3}
                  value={experienceHistory}
                  onChange={(e) => markDirty(setExperienceHistory)(e.target.value)}
                  placeholder="e.g. Software Engineering Intern @ TechCorp — built REST APIs and improved query latency by 40%"
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </section>

          {/* Card 4: Social & Portfolio Links */}
          <section id="profile-section-links" className={CARD_CLASS}>
            <SectionHeader
              icon={Globe}
              title="Social & Portfolio Links"
              description="Help alumni mentors explore your code, background, and live projects."
              accent="amber"
            />

            <div className="space-y-4">
              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <Github className="w-4 h-4 text-slate-500 dark:text-slate-300" />
                  <span>GitHub Profile</span>
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => markDirty(setGithubUrl)(e.target.value)}
                  placeholder="https://github.com/username"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <Linkedin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>LinkedIn Profile</span>
                </label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => markDirty(setLinkedinUrl)(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-2">
                <label className={`${LABEL_CLASS} inline-flex items-center gap-1.5`}>
                  <Globe className="w-4 h-4 text-indigo-500" />
                  <span>Personal Portfolio / Website</span>
                </label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => markDirty(setPortfolioUrl)(e.target.value)}
                  placeholder="https://yourportfolio.dev"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          {/* Card 5: Alumni Mentorship Settings (Alumni Only) */}
          {isAlumni && (
            <section id="profile-section-mentorship" className={CARD_CLASS}>
              <SectionHeader
                icon={Users}
                title="Alumni Mentorship Settings"
                description="Control your mentorship availability and how many students you can guide."
                accent="indigo"
              />

              <div className="space-y-5">
                <label className="p-4 rounded-xl bg-slate-50 dark:bg-[#0d131f] border border-slate-200 dark:border-[#2a3a54] flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Available for Student Mentorship</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Allow students to request 1-on-1 career guidance and mock interviews.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isMentor}
                    onChange={(e) => markDirty(setIsMentor)(e.target.checked)}
                    className="w-5 h-5 rounded accent-indigo-600 cursor-pointer flex-none"
                  />
                </label>

                <div className="space-y-2">
                  <label className={LABEL_CLASS}>Mentorship Bio / Focus Areas</label>
                  <textarea
                    rows={3}
                    value={mentorBio}
                    onChange={(e) => markDirty(setMentorBio)(e.target.value)}
                    placeholder="Share what topics you love mentoring on (e.g. System Design, Resume Reviews, Referrals)..."
                    className={TEXTAREA_CLASS}
                  />
                </div>

                <div className="space-y-2 max-w-xs">
                  <label className={LABEL_CLASS}>Maximum Active Mentees</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxMentees}
                    onChange={(e) => markDirty(setMaxMentees)(Number(e.target.value))}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </section>
          )}
        </form>

        {/* Right: Sticky Live Preview & AI Readiness Sidebar */}
        <aside className="xl:col-span-4 xl:sticky xl:top-6 self-start space-y-6">
          {/* Live Public Card Preview */}
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-indigo-200 dark:border-indigo-500/40 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-[#233147]">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Live Mentor View</span>
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                Preview
              </span>
            </div>

            <div className="flex items-start gap-3.5">
              <img
                src={displayAvatar}
                alt={name || 'Preview'}
                className="w-14 h-14 rounded-xl object-cover ring-2 ring-indigo-500/40 flex-none"
              />
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{name || 'Your Name'}</h3>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 leading-snug">
                  {headline || targetRole || 'Your Headline'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {university || 'College not set'} • {graduationYear || 2026}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bio || 'Your summary will appear here so alumni mentors understand your background at a glance.'}
            </p>

            {skills.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Top Skills ({skills.length})</span>
                <div className="flex flex-wrap gap-1.5">
                  {skills.slice(0, 8).map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0d131f] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2a3a54] text-xs font-medium"
                    >
                      {sk}
                    </span>
                  ))}
                  {skills.length > 8 && (
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold">
                      +{skills.length - 8} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {(featuredProject || certifications) && (
              <div className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-[#233147]">
                {featuredProject && (
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Featured Project</span>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{featuredProject}</p>
                  </div>
                )}
                {certifications && (
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Certifications</span>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{certifications}</p>
                  </div>
                )}
              </div>
            )}

            {(githubUrl || linkedinUrl || portfolioUrl) && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-[#233147] flex flex-wrap gap-2">
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0d131f] hover:bg-slate-200 dark:hover:bg-[#1a2538] text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2a3a54] transition"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-xs font-medium text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 transition"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}
                {portfolioUrl && (
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-xs font-medium text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Portfolio</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Checklist Card */}
          <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-[#233147] shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Matching Checklist</h3>
            <ul className="space-y-2.5">
              {completeness.checks.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(item.section)}
                    className="w-full flex items-center gap-2.5 text-left text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                  >
                    {item.done ? (
                      <Check className="w-4 h-4 text-emerald-500 flex-none stroke-[2.75]" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 flex-none" />
                    )}
                    <span className={item.done ? 'text-slate-600 dark:text-slate-300 line-through decoration-slate-400/50' : 'text-slate-800 dark:text-slate-100 font-medium'}>
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {onOpenAI && (
              <button
                type="button"
                onClick={onOpenAI}
                className="w-full mt-2 px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Bot className="w-4 h-4" />
                <span>Ask AI Career Copilot</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Floating Unsaved Changes Bar */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xl border border-slate-700 dark:border-slate-200 flex items-center gap-4">
          <span className="text-sm font-medium whitespace-nowrap">You have unsaved changes</span>
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={saving}
            className="px-4 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-sm transition disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Now'}
          </button>
        </div>
      )}
    </div>
  );
}
