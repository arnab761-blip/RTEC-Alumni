import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext.jsx';
import { useScrollLock } from '../utils/useScrollLock.js';
import { uploadPdfToCloudinary, formatBytes } from '../utils/cloudinaryUpload.js';
import UserAvatar from '../components/UserAvatar.jsx';
import ComboSelect from '../components/ComboSelect.jsx';
import {
  FileText,
  Search,
  Upload,
  Download,
  Eye,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
  MapPin,
  Briefcase,
  GraduationCap,
  Mail,
  Phone,
  Globe,
  ExternalLink,
  Trash2,
  Edit3,
  Filter,
  RotateCcw,
  Clock,
  ShieldCheck,
  Tag
} from 'lucide-react';

const TARGET_ROLES = [
  'Merchandising',
  'Apparel Production',
  'Wet Processing / Dyeing',
  'Spinning / Yarn',
  'Weaving / Knitting / Fabric',
  'IE (Industrial Engineering)',
  'QA / QC & Compliance',
  'Supply Chain',
  'IT / Software / Data',
  'R&D / Lab',
  'Marketing & Sales',
  'Other'
];

const EXPERIENCE_LEVELS = [
  'Student (Looking for Internship)',
  'Fresher (0-1 yr)',
  'Mid-Level (1-3 yrs)',
  'Experienced (3+ yrs)'
];

const AVAILABILITY_STATUSES = [
  'Immediately Available',
  'Open to Opportunities',
  'Currently Employed (Not Actively Looking)'
];

const LOCATION_OPTIONS = [
  'Dhaka',
  'Gazipur',
  'Narayanganj',
  'Savar/Ashulia',
  'Chattogram',
  'Remote / Anywhere'
];

const DEPARTMENT_OPTIONS = [
  { id: 'Yarn Engineering', short: 'YE', labelEn: 'Yarn Engineering (YE)', labelBn: 'ইয়ার্ন ইঞ্জিনিয়ারিং (YE)' },
  { id: 'Fabric Engineering', short: 'FE', labelEn: 'Fabric Engineering (FE)', labelBn: 'ফ্যাব্রিক ইঞ্জিনিয়ারিং (FE)' },
  { id: 'Wet Process Engineering', short: 'WPE', labelEn: 'Wet Process Engineering (WPE)', labelBn: 'ওয়েট প্রসেস ইঞ্জিনিয়ারিং (WPE)' },
  { id: 'Apparel Engineering', short: 'AE', labelEn: 'Apparel Engineering (AE)', labelBn: 'অ্যাপারেল ইঞ্জিনিয়ারিং (AE)' }
];

const BATCH_OPTIONS = [
  '1st Batch (2018-19)',
  '2nd Batch (2019-20)',
  '3rd Batch (2020-21)',
  '4th Batch (2021-22)',
  '5th Batch (2022-23)',
  '6th Batch (2023-24)',
  '7th Batch (2024-25)',
  '8th Batch (2025-26)'
];

const SUGGESTED_SKILLS = [
  'AutoCAD',
  'Excel',
  'ERP',
  'Python',
  'Gerber/Lectra',
  'Color Matching',
  'CAD/CAM',
  'Photoshop',
  'Merchandising',
  'Quality Control',
  'Data Analysis',
  'Lean Manufacturing'
];

const maskEmail = (email = '') => {
  if (!email || !email.includes('@')) return '•••@rtec.edu';
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}•••@${domain}`;
};

const maskPhone = (phone = '') => {
  if (!phone) return '+880 1XXX-XXXXXX';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length < 6) return '+880 1XXX-XXXXXX';
  return `${digits.slice(0, 4)}••••${digits.slice(-2)}`;
};

export default function CVHub() {
  const {
    cvs = [],
    saveCV,
    deleteCV,
    user,
    students = [],
    alumni = [],
    mySubmission,
    lang = 'en',
    apiBaseUrl = '',
    isAdminEmail
  } = useApp();

  const isBn = lang === 'bn';
  const userEmailLower = (user?.email || '').toLowerCase().trim();
  const isLoggedIn = Boolean(user && user.role && user.role !== 'guest' && userEmailLower);
  const isAuthorizedAdmin = Boolean(user?.role === 'admin' && isAdminEmail?.(user?.email));
  const isPending = Boolean(user?.submissionStatus === 'pending' || mySubmission?.status === 'pending');

  const matchedStudent = useMemo(() => {
    if (!userEmailLower && !user?.regNo) return null;
    return students.find(s =>
      (userEmailLower && s.email?.toLowerCase().trim() === userEmailLower) ||
      (user?.regNo && s.regNo?.toLowerCase().trim() === user.regNo.toLowerCase().trim())
    ) || null;
  }, [students, userEmailLower, user?.regNo]);

  const matchedAlumni = useMemo(() => {
    if (!userEmailLower) return null;
    return alumni.find(a => a.email?.toLowerCase().trim() === userEmailLower && a.isVerified !== false) || null;
  }, [alumni, userEmailLower]);

  const isVerifiedMember = Boolean(
    isLoggedIn &&
    !isPending && (
      isAuthorizedAdmin ||
      matchedAlumni ||
      matchedStudent ||
      mySubmission?.status === 'approved' ||
      user?.submissionStatus === 'approved' ||
      user?.isVerified
    )
  );

  const myCV = useMemo(() => {
    if (!userEmailLower) return null;
    return cvs.find(c => (c.userEmail || '').toLowerCase().trim() === userEmailLower) || null;
  }, [cvs, userEmailLower]);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [batchFilter, setBatchFilter] = useState('All');
  const [expFilter, setExpFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(true);

  // Modals
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewCV, setPreviewCV] = useState(null);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useScrollLock(Boolean(uploadModalOpen || previewCV || authPromptOpen));

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast(prev => (prev?.id === id ? null : prev));
    }, 3800);
  };

  // Upload Form State
  const buildInitialForm = () => ({
    fullName: myCV?.fullName || mySubmission?.name || matchedStudent?.name || matchedAlumni?.name || user?.name || '',
    batch: myCV?.batch || mySubmission?.batch || matchedStudent?.batch || matchedAlumni?.batch || user?.batch || '1st Batch (2018-19)',
    department: myCV?.department || mySubmission?.department || matchedStudent?.department || matchedAlumni?.department || user?.department || 'Yarn Engineering',
    phone: myCV?.phone || mySubmission?.phone || matchedStudent?.phone || matchedAlumni?.phone || user?.phone || '',
    email: myCV?.email || user?.email || '',
    linkedin: myCV?.linkedin || mySubmission?.linkedin || matchedStudent?.linkedin || matchedAlumni?.linkedin || user?.linkedin || '',
    cvFileUrl: myCV?.cvFileUrl || '',
    cvFileName: myCV?.cvFileName || '',
    cvFileSize: myCV?.cvFileSize || 0,
    cvPublicId: myCV?.cvPublicId || '',
    externalLink: myCV?.externalLink || '',
    targetRoles: Array.isArray(myCV?.targetRoles) ? myCV.targetRoles : [],
    experienceLevel: myCV?.experienceLevel || 'Fresher (0-1 yr)',
    skills: Array.isArray(myCV?.skills) ? myCV.skills : [],
    availability: myCV?.availability || 'Immediately Available',
    preferredLocation: myCV?.preferredLocation || 'Dhaka',
    summary: myCV?.summary || ''
  });

  const [form, setForm] = useState(buildInitialForm);
  const [skillInput, setSkillInput] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savingForm, setSavingForm] = useState(false);

  useEffect(() => {
    if (uploadModalOpen) {
      setForm(buildInitialForm());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadModalOpen, myCV]);

  const handlePdfSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setUploadProgress(0);
    try {
      const res = await uploadPdfToCloudinary(file, {
        apiBaseUrl,
        folder: 'rtec-alumni/cvs',
        onProgress: setUploadProgress
      });
      setForm(prev => ({
        ...prev,
        cvFileUrl: res.url,
        cvFileName: res.fileName,
        cvFileSize: res.fileSize,
        cvPublicId: res.publicId
      }));
      showToast(isBn ? 'পিডিএফ সিভি সফলভাবে আপলোড হয়েছে!' : 'PDF CV uploaded successfully!');
    } catch (err) {
      showToast(err.message || (isBn ? 'পিডিএফ আপলোড ব্যর্থ হয়েছে' : 'PDF upload failed'), 'error');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const toggleRole = (role) => {
    setForm(prev => {
      const exists = prev.targetRoles.includes(role);
      return {
        ...prev,
        targetRoles: exists ? prev.targetRoles.filter(r => r !== role) : [...prev.targetRoles, role]
      };
    });
  };

  const addSkill = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return;
    setForm(prev => {
      if (prev.skills.some(s => s.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, skills: [...prev.skills, clean] };
    });
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setForm(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  };

  const handleSubmitCV = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      setAuthPromptOpen(true);
      return;
    }
    if (!form.fullName.trim()) {
      showToast(isBn ? 'পূর্ণ নাম লিখুন' : 'Please enter your full name', 'error');
      return;
    }
    if (!form.cvFileUrl && !form.externalLink.trim()) {
      showToast(isBn ? 'অন্তত একটি PDF সিভি আপলোড করুন অথবা Drive/Portfolio লিংক দিন' : 'Please upload a PDF CV or provide a Google Drive / Portfolio link', 'error');
      return;
    }
    if (form.targetRoles.length === 0) {
      showToast(isBn ? 'অন্তত একটি Target Role নির্বাচন করুন' : 'Please select at least one Target Role', 'error');
      return;
    }

    setSavingForm(true);
    try {
      await saveCV({
        ...myCV,
        ...form,
        userId: user?.id || '',
        userEmail: userEmailLower,
        regNo: user?.regNo || matchedStudent?.regNo || '',
        avatar: user?.avatar || matchedStudent?.avatar || matchedAlumni?.avatar || '',
        isVerified: isVerifiedMember
      });
      setUploadModalOpen(false);
      showToast(
        myCV
          ? (isBn ? 'আপনার সিভি আপডেট করা হয়েছে!' : 'Your CV has been updated!')
          : (isBn ? 'আপনার সিভি সফলভাবে CV Hub-এ যুক্ত হয়েছে!' : 'Your CV is now live on RTEC CV Hub!')
      );
    } catch (err) {
      showToast(err.message || (isBn ? 'সিভি সংরক্ষণ করা যায়নি' : 'Failed to save CV'), 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteOwnCV = async (id) => {
    try {
      await deleteCV(id);
      setUploadModalOpen(false);
      showToast(isBn ? 'আপনার সিভি মুছে ফেলা হয়েছে।' : 'Your CV has been removed.');
    } catch {
      showToast(isBn ? 'মুছে ফেলতে সমস্যা হয়েছে' : 'Failed to delete CV', 'error');
    }
  };

  const handleProtectedAction = (action) => {
    if (!isVerifiedMember) {
      setAuthPromptOpen(true);
      return;
    }
    action();
  };

  const handleDownloadCV = (cv) => {
    handleProtectedAction(() => {
      const targetUrl = cv.cvFileUrl || cv.externalLink;
      if (!targetUrl) return;
      if (cv.cvFileUrl && cv.cvFileUrl.includes('/upload/')) {
        const dlUrl = cv.cvFileUrl.replace('/upload/', '/upload/fl_attachment/');
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = cv.cvFileName || `${cv.fullName || 'RTEC'}-CV.pdf`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
    });
  };

  // Filtered CVs
  const filteredCVs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cvs.filter(cv => {
      if (q) {
        const haystack = [
          cv.fullName,
          cv.batch,
          cv.department,
          cv.experienceLevel,
          cv.preferredLocation,
          cv.summary,
          ...(cv.targetRoles || []),
          ...(cv.skills || [])
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (roleFilter !== 'All' && !(cv.targetRoles || []).includes(roleFilter)) return false;
      if (deptFilter !== 'All') {
        const deptStr = (cv.department || '').toLowerCase();
        if (!deptStr.includes(deptFilter.toLowerCase())) return false;
      }
      if (batchFilter !== 'All' && cv.batch !== batchFilter) return false;
      if (expFilter !== 'All' && cv.experienceLevel !== expFilter) return false;
      if (availFilter !== 'All' && cv.availability !== availFilter) return false;
      return true;
    });
  }, [cvs, searchQuery, roleFilter, deptFilter, batchFilter, expFilter, availFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setRoleFilter('All');
    setDeptFilter('All');
    setBatchFilter('All');
    setExpFilter('All');
    setAvailFilter('All');
  };

  const availabilityBadgeStyle = (status) => {
    if (status === 'Immediately Available') {
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    }
    if (status === 'Open to Opportunities') {
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    }
    return 'bg-stone-500/15 text-stone-600 dark:text-stone-400 border-stone-500/30';
  };

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 right-4 z-[90] px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-sans font-semibold max-w-sm ${
              toast.type === 'error'
                ? 'bg-red-50 dark:bg-[#2A1515] border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                : 'bg-emerald-50 dark:bg-[#14261E] border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Section */}
      <div className="plaque-elevated rounded-2xl p-6 sm:p-8 border border-[#C5A880]/30 shadow-xl mb-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#BD452F]/12 text-[#BD452F] dark:text-[#DE644E] border border-[#BD452F]/25 text-[11px] font-mono-tech uppercase tracking-wider font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isBn ? 'ট্যালেন্ট ফাইন্ডার ও সিভি রিপোজিটরি' : 'RTEC Talent Finder & CV Repository'}</span>
            </div>
            <h1 className="font-serif-regal font-bold text-2xl sm:text-4xl text-[#0C0A09] dark:text-[#FDFBF7]">
              {isBn ? 'RTEC CV Hub ও ট্যালেন্ট ফাইন্ডার' : 'RTEC CV Hub & Talent Finder'}
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A89884] font-sans leading-relaxed">
              {isBn
                ? 'সিনিয়র অ্যালামনাই ও রিক্রুটাররা স্কিল, ডিপার্টমেন্ট বা জব রোল দিয়ে সার্চ করে মুহূর্তেই যোগ্য RTEC শিক্ষার্থী ও গ্র্যাজুয়েটদের সিভি খুঁজে পেতে পারেন।'
                : 'Senior alumni and industry leaders can instantly search by skill, department, or target role to discover and download verified RTEC student & graduate CVs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="btn-agency px-5 py-3 rounded-xl text-xs sm:text-sm font-sans font-bold flex items-center gap-2 cursor-pointer shadow-lg"
              >
                {myCV ? <Edit3 className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                <span>
                  {myCV
                    ? (isBn ? 'আমার সিভি আপডেট করুন' : 'Update My CV')
                    : (isBn ? 'সিভি আপলোড করুন' : 'Upload Your CV')}
                </span>
              </button>
            ) : (
              <Link
                to="/auth"
                className="btn-agency px-5 py-3 rounded-xl text-xs sm:text-sm font-sans font-bold flex items-center gap-2 shadow-lg"
              >
                <Lock className="w-4 h-4" />
                <span>{isBn ? 'সিভি আপলোড করতে লগইন করুন' : 'Sign In to Upload CV'}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Privacy Banner for Non-Verified Visitors */}
        {!isVerifiedMember && (
          <div className="mt-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {isBn
                  ? 'প্রাইভেসি সুরক্ষার জন্য শুধুমাত্র লগইন করা ও ভেরিফায়েড RTEC মেম্বার/অ্যালামনাইরা সিভি প্রিভিউ, ডাউনলোড এবং পূর্ণ কনটাক্ট দেখতে পারবেন।'
                  : 'For member privacy, full contact details, PDF preview, and CV downloads are restricted to logged-in & verified RTEC members.'}
              </span>
            </div>
            {!isLoggedIn && (
              <Link
                to="/auth"
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 text-center"
              >
                {isBn ? 'লগইন করুন' : 'Sign In'}
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Search & Multi-Filter Bar */}
      <div className="plaque-elevated rounded-2xl p-4 sm:p-6 border border-[#C5A880]/25 shadow-md mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C734B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBn
                  ? 'নাম, স্কিল (Python, AutoCAD, ERP), রোল (Dyeing, Merchandising, IT) লিখে খুঁজুন...'
                  : 'Search by name, skill (Python, AutoCAD, ERP), or role (Dyeing, Merchandising, IT)...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/30 text-sm text-[#1C1917] dark:text-[#FDFBF7] focus:outline-none focus:border-[#BD452F]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(v => !v)}
            className="px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/30 text-xs font-mono-tech font-bold text-[#57534E] dark:text-[#DFCA9E] flex items-center justify-center gap-2 hover:border-[#C5A880] cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            <span>{isBn ? 'ফিল্টার' : 'Filters'}</span>
          </button>
          {(searchQuery || roleFilter !== 'All' || deptFilter !== 'All' || batchFilter !== 'All' || expFilter !== 'All' || availFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 py-2.5 rounded-xl bg-[#BD452F]/10 text-[#BD452F] dark:text-[#DE644E] border border-[#BD452F]/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isBn ? 'রিসেট' : 'Reset'}</span>
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#C5A880]/15">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
            >
              <option value="All">{isBn ? 'সব জব রোল / ফিল্ড' : 'All Target Roles'}</option>
              {TARGET_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
            >
              <option value="All">{isBn ? 'সব ডিপার্টমেন্ট' : 'All Departments'}</option>
              {DEPARTMENT_OPTIONS.map(d => (
                <option key={d.id} value={d.id}>{isBn ? d.labelBn : d.labelEn}</option>
              ))}
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
            >
              <option value="All">{isBn ? 'সব ব্যাচ' : 'All Batches'}</option>
              {BATCH_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>

            <select
              value={expFilter}
              onChange={(e) => setExpFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
            >
              <option value="All">{isBn ? 'সব এক্সপেরিয়েন্স' : 'All Experience Levels'}</option>
              {EXPERIENCE_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>

            <select
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
            >
              <option value="All">{isBn ? 'সব অ্যাভেইলেবিলিটি' : 'All Availability'}</option>
              {AVAILABILITY_STATUSES.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#57534E] dark:text-[#A89884] pt-1">
          <span>
            {isBn
              ? `মোট ${filteredCVs.length}টি সিভি পাওয়া গেছে`
              : `Showing ${filteredCVs.length} candidate${filteredCVs.length === 1 ? '' : 's'}`}
          </span>
          {myCV && (
            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isBn ? 'আপনার সিভি পাবলিশ করা আছে' : 'Your CV is published'}
            </span>
          )}
        </div>
      </div>

      {/* Candidate Cards Grid */}
      {filteredCVs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCVs.map((cv) => {
            const isOwn = userEmailLower && (cv.userEmail || '').toLowerCase() === userEmailLower;
            const updatedDate = cv.updatedAt ? new Date(cv.updatedAt).toLocaleDateString() : '';

            return (
              <motion.div
                key={cv.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="plaque-elevated rounded-2xl p-5 border border-[#C5A880]/25 hover:border-[#C5A880]/55 transition-all flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="space-y-3.5">
                  {/* Top Row: Avatar, Name, Batch, Dept */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        src={cv.avatar}
                        name={cv.fullName}
                        size="w-12 h-12"
                        className="border border-[#C5A880]/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-serif-regal font-bold text-base text-[#0C0A09] dark:text-[#FDFBF7] truncate">
                            {cv.fullName}
                          </h3>
                          {cv.isVerified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" title="Verified RTEC Member" />
                          )}
                        </div>
                        <p className="text-xs font-mono-tech text-[#854D0E] dark:text-[#DFCA9E] truncate">
                          {cv.batch}
                        </p>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A89884] truncate">
                          {cv.department}
                        </p>
                      </div>
                    </div>
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => setUploadModalOpen(true)}
                        className="p-1.5 rounded-lg bg-[#C5A880]/15 text-[#854D0E] dark:text-[#DFCA9E] hover:bg-[#C5A880]/25 cursor-pointer"
                        title={isBn ? 'এডিট করুন' : 'Edit My CV'}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Badges: Experience & Availability */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-[#BD452F]/10 text-[#BD452F] dark:text-[#DE644E] border border-[#BD452F]/25">
                      {cv.experienceLevel}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech font-bold border ${availabilityBadgeStyle(cv.availability)}`}>
                      {cv.availability}
                    </span>
                  </div>

                  {/* Target Roles */}
                  {Array.isArray(cv.targetRoles) && cv.targetRoles.length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-[#1C1917] dark:text-[#EDE8DF] font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-[#8C734B] shrink-0" />
                      <span className="truncate">{cv.targetRoles.slice(0, 2).join(', ')}{cv.targetRoles.length > 2 ? ` +${cv.targetRoles.length - 2}` : ''}</span>
                    </div>
                  )}

                  {/* Summary */}
                  {cv.summary && (
                    <p className="text-xs text-[#57534E] dark:text-[#A89884] line-clamp-2 leading-relaxed">
                      {cv.summary}
                    </p>
                  )}

                  {/* Top 3-5 Skills */}
                  {Array.isArray(cv.skills) && cv.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {cv.skills.slice(0, 5).map(skill => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 text-[10px] font-mono-tech text-[#57534E] dark:text-[#DCD3C1]"
                        >
                          {skill}
                        </span>
                      ))}
                      {cv.skills.length > 5 && (
                        <span className="text-[10px] font-mono-tech text-[#8C734B] px-1">
                          +{cv.skills.length - 5}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Location & Contact Quick Info */}
                  <div className="pt-2 border-t border-[#C5A880]/15 space-y-1 text-[11px] text-[#57534E] dark:text-[#A89884]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#BD452F]" />
                        {cv.preferredLocation || 'Dhaka'}
                      </span>
                      {updatedDate && (
                        <span className="flex items-center gap-1 font-mono-tech text-[10px]">
                          <Clock className="w-3 h-3" />
                          {updatedDate}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleProtectedAction(() => {
                          if (cv.email) window.location.href = `mailto:${cv.email}`;
                        })}
                        className="flex items-center gap-1 hover:text-[#BD452F] dark:hover:text-[#DFCA9E] cursor-pointer"
                      >
                        <Mail className="w-3 h-3" />
                        <span>{isVerifiedMember ? (cv.email || 'N/A') : maskEmail(cv.email)}</span>
                      </button>

                      {cv.phone && (
                        <button
                          type="button"
                          onClick={() => handleProtectedAction(() => {
                            window.location.href = `tel:${cv.phone}`;
                          })}
                          className="flex items-center gap-1 hover:text-[#BD452F] dark:hover:text-[#DFCA9E] cursor-pointer"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{isVerifiedMember ? cv.phone : maskPhone(cv.phone)}</span>
                        </button>
                      )}

                      {cv.linkedin && (
                        <a
                          href={cv.linkedin.startsWith('http') ? cv.linkedin : `https://${cv.linkedin}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          <span>LinkedIn</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-2">
                  {(cv.cvFileUrl || cv.externalLink) && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleProtectedAction(() => setPreviewCV(cv))}
                        className="px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/35 hover:border-[#C5A880] text-xs font-bold text-[#1C1917] dark:text-[#FDFBF7] flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        {isVerifiedMember ? <Eye className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-600" />}
                        <span>{isBn ? 'সিভি দেখুন' : 'Preview CV'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadCV(cv)}
                        className="btn-agency px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isVerifiedMember ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        <span>{isBn ? 'ডাউনলোড' : 'Download'}</span>
                      </button>
                    </div>
                  )}

                  {cv.externalLink && (
                    <button
                      type="button"
                      onClick={() => handleProtectedAction(() => {
                        const url = cv.externalLink.startsWith('http') ? cv.externalLink : `https://${cv.externalLink}`;
                        window.open(url, '_blank', 'noopener,noreferrer');
                      })}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#1E3A2F]/10 dark:bg-emerald-500/10 border border-[#1E3A2F]/25 dark:border-emerald-500/25 hover:border-[#1E3A2F]/50 text-xs font-bold text-[#1E3A2F] dark:text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      {isVerifiedMember ? <ExternalLink className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-600" />}
                      <span>{isBn ? 'পোর্টফোলিও / ড্রাইভ লিংক দেখুন' : 'View Portfolio / Drive Link'}</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="plaque-elevated rounded-2xl p-10 text-center border border-[#C5A880]/25 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C5A880]/15 text-[#854D0E] dark:text-[#DFCA9E] flex items-center justify-center">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="font-serif-regal font-bold text-lg text-[#0C0A09] dark:text-[#FDFBF7]">
            {isBn ? 'কোনো সিভি পাওয়া যায়নি' : 'No Matching CVs Found'}
          </h3>
          <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A89884] max-w-md mx-auto">
            {cvs.length === 0
              ? (isBn ? 'এখনো কেউ সিভি আপলোড করেননি। প্রথম RTEC সদস্য হিসেবে আপনার সিভি আপলোড করুন!' : 'No CVs have been uploaded yet. Be the first RTEC member to upload your CV!')
              : (isBn ? 'অন্য কিওয়ার্ড বা ফিল্টার দিয়ে আবার চেষ্টা করুন।' : 'Try adjusting your search keywords or clearing filters.')}
          </p>
          {isLoggedIn && (
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="btn-agency px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{isBn ? 'সিভি আপলোড করুন' : 'Upload Your CV'}</span>
            </button>
          )}
        </div>
      )}

      {/* CV Upload / Manage Modal */}
      {uploadModalOpen && createPortal(
        <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#FAF9F6] dark:bg-[#181715] border border-[#C5A880]/35 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#C5A880]/20 pb-3">
              <div>
                <h2 className="font-serif-regal font-bold text-lg sm:text-xl text-[#0C0A09] dark:text-[#FDFBF7]">
                  {myCV ? (isBn ? 'সিভি আপডেট ও ম্যানেজ করুন' : 'Update & Manage Your CV') : (isBn ? 'RTEC CV Hub-এ সিভি আপলোড করুন' : 'Upload CV to RTEC CV Hub')}
                </h2>
                <p className="text-[11px] text-[#57534E] dark:text-[#A89884]">
                  {isBn ? 'শুধুমাত্র PDF ফরম্যাট (সর্বোচ্চ ৫ এমবি) অথবা Google Drive লিংক' : 'PDF format only (max 5 MB) or optional Drive/Portfolio link'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCV} className="space-y-4">
              {/* PDF Upload Box */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#121110] border border-dashed border-[#C5A880]/50 space-y-2.5">
                <label className="block text-xs font-bold text-[#1C1917] dark:text-[#EDE8DF]">
                  {isBn ? 'সিভি ফাইল আপলোড (PDF, সর্বোচ্চ 5MB)' : 'CV File Upload (PDF only, max 5MB)'}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="px-4 py-2 rounded-lg bg-[#BD452F] hover:bg-[#9E3522] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition">
                    <Upload className="w-4 h-4" />
                    <span>{uploadingPdf ? `${uploadProgress}%` : (isBn ? 'PDF ফাইল নির্বাচন করুন' : 'Choose PDF File')}</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfSelect}
                      disabled={uploadingPdf}
                      className="hidden"
                    />
                  </label>
                  {form.cvFileUrl && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="truncate max-w-[220px]">{form.cvFileName || 'CV.pdf'}</span>
                      {form.cvFileSize > 0 && <span className="text-[10px] opacity-80">({formatBytes(form.cvFileSize)})</span>}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] text-[#57534E] dark:text-[#A89884] mb-1">
                    {isBn ? 'পোর্টফোলিও / গুগল ড্রাইভ লিংক (ঐচ্ছিক — PDF সিভির সাথেই দেখাবে)' : 'Portfolio / Google Drive Link (Optional — shown alongside your PDF CV)'}
                  </label>
                  <input
                    type="url"
                    value={form.externalLink}
                    onChange={(e) => setForm(prev => ({ ...prev, externalLink: e.target.value }))}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#181715] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF]"
                  />
                </div>
              </div>

              {/* Basic Profile Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'পূর্ণ নাম *' : 'Full Name *'}</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm(prev => ({ ...prev, fullName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'ব্যাচ *' : 'Batch *'}</label>
                  <select
                    value={form.batch}
                    onChange={(e) => setForm(prev => ({ ...prev, batch: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  >
                    {BATCH_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'ডিপার্টমেন্ট *' : 'Academic Department *'}</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  >
                    {DEPARTMENT_OPTIONS.map(d => <option key={d.id} value={d.id}>{d.labelEn}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'এক্সপেরিয়েন্স লেভেল *' : 'Experience Level *'}</label>
                  <select
                    value={form.experienceLevel}
                    onChange={(e) => setForm(prev => ({ ...prev, experienceLevel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  >
                    {EXPERIENCE_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              {/* Target Roles Multi-Select */}
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {isBn ? 'টার্গেট রোল / পছন্দের ফিল্ড (একাধিক নির্বাচন করুন) *' : 'Target Role / Preferred Field (Select one or more) *'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TARGET_ROLES.map(role => {
                    const active = form.targetRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleRole(role)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-[#BD452F] text-white border-[#BD452F]'
                            : 'bg-white dark:bg-[#121110] text-[#57534E] dark:text-[#A89884] border-[#C5A880]/30 hover:border-[#C5A880]'
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Key Skills Tag Input */}
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {isBn ? 'মূল দক্ষতা (Key Skills)' : 'Key Skills (Tags)'}
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                    placeholder={isBn ? 'স্কিল লিখে Enter চাপুন (যেমন AutoCAD, Python)' : 'Type a skill and press Enter (e.g. AutoCAD, Python)'}
                    className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => addSkill(skillInput)}
                    className="px-3 py-2 rounded-lg bg-[#C5A880]/20 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {form.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {form.skills.map(s => (
                      <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E3A2F]/15 dark:bg-[#C5A880]/15 text-xs font-medium">
                        <Tag className="w-3 h-3" />
                        {s}
                        <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-500 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_SKILLS.filter(s => !form.skills.includes(s)).slice(0, 8).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="text-[10px] px-2 py-0.5 rounded bg-black/5 dark:bg-white/5 hover:bg-[#C5A880]/20 text-[#57534E] dark:text-[#A89884] cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability, Location, Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'অ্যাভেইলেবিলিটি স্ট্যাটাস' : 'Availability Status'}</label>
                  <ComboSelect
                    value={form.availability}
                    onChange={(val) => setForm(prev => ({ ...prev, availability: val }))}
                    options={AVAILABILITY_STATUSES}
                    placeholder={isBn ? 'লিখুন বা তালিকা থেকে বেছে নিন' : 'Type or choose from list'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'পছন্দের জব লোকেশন' : 'Preferred Job Location'}</label>
                  <ComboSelect
                    value={form.preferredLocation}
                    onChange={(val) => setForm(prev => ({ ...prev, preferredLocation: val }))}
                    options={LOCATION_OPTIONS}
                    placeholder={isBn ? 'লোকেশন লিখুন (যেমন Dhaka, Gazipur)' : 'Type location (e.g. Dhaka, Gazipur)'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'ফোন নম্বর' : 'Phone Number'}</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">LinkedIn URL</label>
                  <input
                    type="text"
                    value={form.linkedin}
                    onChange={(e) => setForm(prev => ({ ...prev, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>
              </div>

              {/* Short Career Summary */}
              <div>
                <label className="block text-xs font-bold mb-1">
                  {isBn ? 'সংক্ষিপ্ত ক্যারিয়ার পরিচিতি (২–৩ লাইন)' : 'Short Career Summary (2-3 lines)'}
                </label>
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm(prev => ({ ...prev, summary: e.target.value }))}
                  placeholder={isBn ? 'আপনার দক্ষতা, প্রজেক্ট বা ক্যারিয়ার লক্ষ্য সংক্ষেপে লিখুন...' : 'Briefly highlight your core skills, thesis/projects, or career objective...'}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs resize-none"
                />
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#C5A880]/20">
                {myCV ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteOwnCV(myCV.id)}
                    className="px-3.5 py-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'সিভি মুছে ফেলুন' : 'Delete CV'}</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#C5A880]/30 text-xs font-bold cursor-pointer"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={savingForm || uploadingPdf}
                    className="btn-agency px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingForm
                      ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...')
                      : (myCV ? (isBn ? 'আপডেট করুন' : 'Update CV') : (isBn ? 'পাবলিশ করুন' : 'Publish CV'))}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>,
        document.body
      )}

      {/* PDF Preview Modal */}
      {previewCV && createPortal(
        <div className="fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#FAF9F6] dark:bg-[#181715] border border-[#C5A880]/35 rounded-2xl w-full max-w-4xl h-[88vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#C5A880]/20">
              <div className="min-w-0">
                <h3 className="font-serif-regal font-bold text-base sm:text-lg text-[#0C0A09] dark:text-[#FDFBF7] truncate">
                  {previewCV.fullName} — {isBn ? 'সিভি প্রিভিউ' : 'CV Preview'}
                </h3>
                <p className="text-[11px] text-[#57534E] dark:text-[#A89884] truncate">
                  {previewCV.batch} • {previewCV.department}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewCV.externalLink && (
                  <a
                    href={previewCV.externalLink.startsWith('http') ? previewCV.externalLink : `https://${previewCV.externalLink}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#1E3A2F]/12 text-[#1E3A2F] dark:text-emerald-300 border border-[#1E3A2F]/25 text-xs font-bold flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isBn ? 'পোর্টফোলিও' : 'Portfolio'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadCV(previewCV)}
                  className="btn-agency px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ডাউনলোড' : 'Download'}</span>
                </button>
                <a
                  href={previewCV.cvFileUrl || previewCV.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg border border-[#C5A880]/30 hover:bg-black/5 dark:hover:bg-white/5"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewCV(null)}
                  className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-stone-200 dark:bg-[#121110] relative">
              {previewCV.cvFileUrl ? (
                <iframe
                  src={`https://docs.google.com/gview?url=${encodeURIComponent(previewCV.cvFileUrl)}&embedded=true`}
                  title={`${previewCV.fullName} CV`}
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <FileText className="w-12 h-12 text-[#8C734B]" />
                  <p className="text-sm font-medium">
                    {isBn ? 'এই সিভিটি এক্সটার্নাল লিংকে সংরক্ষিত আছে।' : 'This CV is hosted via an external link.'}
                  </p>
                  <a
                    href={previewCV.externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-agency px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{isBn ? 'সিভি ওপেন করুন' : 'Open External CV'}</span>
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Auth / Verification Prompt Modal */}
      {authPromptOpen && createPortal(
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#FAF9F6] dark:bg-[#181715] border border-[#C5A880]/40 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center border border-amber-500/30">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif-regal font-bold text-lg text-[#0C0A09] dark:text-[#FDFBF7]">
              {isBn ? 'ভেরিফায়েড মেম্বার অ্যাক্সেস প্রয়োজন' : 'Verified Member Access Required'}
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A89884] leading-relaxed">
              {isBn
                ? 'শিক্ষার্থী ও অ্যালামনাইদের ব্যক্তিগত ফোন নম্বর, ইমেইল ও সিভি সুরক্ষিত রাখতে শুধুমাত্র লগইন করা ও ভেরিফায়েড RTEC মেম্বাররাই সিভি প্রিভিউ ও ডাউনলোড করতে পারেন।'
                : 'To protect personal phone numbers, emails, and resumes, only logged-in & verified RTEC members or alumni can preview and download CVs.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAuthPromptOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#C5A880]/30 text-xs font-bold cursor-pointer"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
              {!isLoggedIn ? (
                <Link
                  to="/auth"
                  onClick={() => setAuthPromptOpen(false)}
                  className="btn-agency px-5 py-2 rounded-xl text-xs font-bold"
                >
                  {isBn ? 'লগইন / সাইন ইন করুন' : 'Sign In Now'}
                </Link>
              ) : (
                <Link
                  to="/profile"
                  onClick={() => setAuthPromptOpen(false)}
                  className="btn-agency px-5 py-2 rounded-xl text-xs font-bold"
                >
                  {isBn ? 'প্রোফাইল ভেরিফাই করুন' : 'Complete Verification'}
                </Link>
              )}
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </div>
  );
}
