import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Mic,
  Music,
  Headphones,
  FileText,
  Smartphone,
  Video,
  HeartHandshake,
  Sparkles,
  Plus,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  Layers,
  Settings,
  Users,
  Stethoscope,
  Heart,
  Check,
  X,
  Tag,
  Image as ImageIcon,
  Globe,
  Sliders,
  AlertCircle,
  FileUp,
  FileDown,
  Upload,
  PhoneCall,
  Phone,
  MessageSquare,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react';
import {
  ADMIN_PASS,
  RESOURCE_CATEGORIES,
  DEFAULT_RESOURCE_CATEGORIES,
  DEFAULT_ISSUES,
  DEFAULT_RESOURCE_TYPES,
  INITIAL_SITE_SETTINGS,
} from '../constants';
import { DEFAULT_CRISIS_LINES, CANADIAN_REGIONS } from '../data/crisisLines';
import { getDailyVerse } from '../data/dailyVerses';
import { genId } from '../initialData';
import BookingLog from './BookingLog';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';
import { getCategoryIcon, resourceLinkLabel } from './ResourcesPage';

function compressAndResizeImage(file, maxWidth = 600, maxHeight = 600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

const EMPTY_PROVIDER = {
  name: '',
  role: 'Therapist',
  credentials: '',
  location: '',
  focus: '',
  price: '',
  bio: '',
  calendly: '',
  imageUrl: '',
};

const EMPTY_RESOURCE = {
  title: '',
  author: '',
  note: '',
  about: '',
  issue: 'Anxiety',
  type: 'Worksheet',
  category: 'Worksheets',
  linkUrl: '',
  buttonLabel: '',
  imageUrl: '',
  fileUrl: '',
  fileType: '',
  fileName: '',
  fileSize: '',
  badge: '',
};

const EMPTY_TEAM_MEMBER = {
  name: '',
  title: '',
  bio: '',
  imageUrl: '',
};

const EMPTY_CRISIS_LINE = {
  name: '',
  region: 'National',
  category: 'Crisis & Emotional Support',
  phone: '',
  phoneDisplay: '',
  altPhone: '',
  text: '',
  textInstruction: '',
  hours: '24/7',
  languages: 'English and French',
  description: '',
  verified: 'Official Canadian Registry',
  urgent: false,
};

export default function AdminPage({
  therapists = [],
  psychiatrists = [],
  resources = [],
  team = [],
  categories = DEFAULT_RESOURCE_CATEGORIES,
  issues = DEFAULT_ISSUES,
  resourceTypes = DEFAULT_RESOURCE_TYPES,
  crisisLines = DEFAULT_CRISIS_LINES,
  siteSettings = INITIAL_SITE_SETTINGS,
  setTherapists,
  setPsychiatrists,
  setResources,
  setTeam,
  setCategories,
  setIssues,
  setResourceTypes,
  setCrisisLines,
  setSiteSettings,
  session,
  onBack,
}) {
  // Tab state: 'resources', 'crisis', 'practitioners', 'team', 'prayers', 'settings'
  const [activeTab, setActiveTab] = useState('resources');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [prayers, setPrayers] = useState([]);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

  // Form states
  const [providerForm, setProviderForm] = useState(EMPTY_PROVIDER);
  const [resourceForm, setResourceForm] = useState(EMPTY_RESOURCE);
  const [teamForm, setTeamForm] = useState(EMPTY_TEAM_MEMBER);
  const [settingsForm, setSettingsForm] = useState(siteSettings);
  const [crisisForm, setCrisisForm] = useState(EMPTY_CRISIS_LINE);

  const [editingProviderId, setEditingProviderId] = useState(null);
  const [editingResourceId, setEditingResourceId] = useState(null);
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [editingCrisisId, setEditingCrisisId] = useState(null);

  // Issues and Resource Types List State
  const [issuesList, setIssuesList] = useState(() => {
    const local = localStorage.getItem('rapha-cares-issues');
    return local ? JSON.parse(local) : (issues && issues.length > 0 ? issues : DEFAULT_ISSUES);
  });

  const [typesList, setTypesList] = useState(() => {
    const local = localStorage.getItem('rapha-cares-resource-types');
    return local ? JSON.parse(local) : (resourceTypes && resourceTypes.length > 0 ? resourceTypes : DEFAULT_RESOURCE_TYPES);
  });

  const [crisisList, setCrisisList] = useState(() => {
    const local = localStorage.getItem('rapha-cares-crisis-lines');
    return local ? JSON.parse(local) : (crisisLines && crisisLines.length > 0 ? crisisLines : DEFAULT_CRISIS_LINES);
  });

  // Custom Category / Issue / Type Inline inputs
  const [isAddingNewIssue, setIsAddingNewIssue] = useState(false);
  const [newIssueName, setNewIssueName] = useState('');
  const [isAddingNewType, setIsAddingNewType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');

  // Search & Filter in Admin
  const [resourceSearch, setResourceSearch] = useState('');
  const [resourceIssueFilter, setResourceIssueFilter] = useState('All');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('All');
  const [crisisSearch, setCrisisSearch] = useState('');
  const [crisisRegionFilter, setCrisisRegionFilter] = useState('All');

  // Provider photo upload state
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Team photo upload state
  const [teamShowUrlInput, setTeamShowUrlInput] = useState(false);
  const [teamIsUploading, setTeamIsUploading] = useState(false);
  const [teamUploadError, setTeamUploadError] = useState('');
  const [teamIsDragging, setTeamIsDragging] = useState(false);

  // Resource multi-file upload state (PDF, Image, Video)
  const [resourceFileUploading, setResourceFileUploading] = useState(false);
  const [resourceFileError, setResourceFileError] = useState('');
  const [resourceFileDragging, setResourceFileDragging] = useState(false);
  const [resourceCoverDragging, setResourceCoverDragging] = useState(false);
  const [resourceShowCoverUrl, setResourceShowCoverUrl] = useState(false);

  // Sync settingsForm if external siteSettings changes
  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  // Combine unique issues and types
  const availableIssues = useMemo(() => {
    const set = new Set([...issuesList, ...DEFAULT_ISSUES]);
    resources.forEach((r) => {
      if (r.issue && r.issue.trim()) set.add(r.issue.trim());
    });
    return Array.from(set);
  }, [issuesList, resources]);

  const availableTypes = useMemo(() => {
    const set = new Set([...typesList, ...DEFAULT_RESOURCE_TYPES]);
    resources.forEach((r) => {
      if (r.type && r.type.trim()) set.add(r.type.trim());
      else if (r.category && r.category.trim()) set.add(r.category.trim());
    });
    return Array.from(set);
  }, [typesList, resources]);

  // Check authentication
  const isAuthenticated = isSupabaseConfigured()
    ? !!session && session.user?.email?.toLowerCase() === 'weareraphacares@gmail.com'
    : localStorage.getItem('rapha-cares-local-auth') === 'true';

  // Load prayer requests
  useEffect(() => {
    if (!isAuthenticated) return;

    async function loadPrayers() {
      if (isSupabaseConfigured()) {
        try {
          const { data, error } = await supabase
            .from('prayer_requests')
            .select('*')
            .order('created_at', { ascending: false });
          if (error) throw error;
          setPrayers(data || []);
        } catch (err) {
          console.error('Error loading prayer requests:', err);
        }
      } else {
        const local = JSON.parse(localStorage.getItem('rapha-cares-local-prayers') || '[]');
        setPrayers(local);
      }
    }

    loadPrayers();
  }, [isAuthenticated]);

  // Inactivity timeout (15 min)
  useEffect(() => {
    if (!isAuthenticated) return;

    let timeoutId;
    const INACTIVITY_TIMEOUT = 15 * 60 * 1000;

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleLogout();
        alert('You have been logged out due to inactivity for safety.');
      }, INACTIVITY_TIMEOUT);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [isAuthenticated]);

  function showToast(msg) {
    setSaveSuccessMessage(msg);
    setTimeout(() => setSaveSuccessMessage(''), 4000);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setIsLoading(true);

    if (isSupabaseConfigured()) {
      try {
        if (email.trim().toLowerCase() !== 'weareraphacares@gmail.com') {
          setAuthError('Access Denied: Only weareraphacares@gmail.com is authorized.');
          setIsLoading(false);
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error) {
          setAuthError(error.message);
        }
      } catch (err) {
        console.error('Login error:', err);
        setAuthError('An unexpected login error occurred.');
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
      if (password === ADMIN_PASS) {
        setAuthError('');
        localStorage.setItem('rapha-cares-local-auth', 'true');
        setEmail('');
        setPassword('');
      } else {
        setAuthError('Incorrect password in fallback mode.');
      }
    }
  }

  function handleLogout() {
    if (isSupabaseConfigured()) {
      supabase.auth.signOut();
    } else {
      localStorage.removeItem('rapha-cares-local-auth');
      window.location.reload();
    }
  }

  // --- Image Handlers ---
  const processImageFile = async (file, type) => {
    if (!file.type.startsWith('image/')) {
      const err = 'Please select a valid image file (PNG, JPG, WEBP).';
      if (type === 'provider') setUploadError(err);
      else if (type === 'team') setTeamUploadError(err);
      else setResourceFileError(err);
      return;
    }

    if (type === 'provider') {
      setIsUploading(true);
      setUploadError('');
    } else if (type === 'team') {
      setTeamIsUploading(true);
      setTeamUploadError('');
    }

    try {
      const base64Data = await compressAndResizeImage(file);
      if (type === 'provider') updateProviderForm('imageUrl', base64Data);
      else if (type === 'team') updateTeamForm('imageUrl', base64Data);
      else updateResourceForm('imageUrl', base64Data);
    } catch (err) {
      console.error('Error processing image:', err);
      const msg = 'Failed to process image. Please try again.';
      if (type === 'provider') setUploadError(msg);
      else if (type === 'team') setTeamUploadError(msg);
      else setResourceFileError(msg);
    } finally {
      if (type === 'provider') setIsUploading(false);
      else if (type === 'team') setTeamIsUploading(false);
    }
  };

  // --- Multi-format Resource File Upload (PDF, JPEG, Video) ---
  const handleResourceAttachment = (file) => {
    if (!file) return;
    setResourceFileError('');
    setResourceFileUploading(true);

    try {
      const fileName = file.name;
      const fileMime = file.type || '';
      let detectedType = 'file';

      if (fileMime === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) {
        detectedType = 'pdf';
      } else if (fileMime.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(fileName)) {
        detectedType = 'image';
      } else if (fileMime.startsWith('video/') || /\.(mp4|webm|mov|ogg)$/i.test(fileName)) {
        detectedType = 'video';
      }

      // Check size limit: 25MB for local base64 storage
      if (file.size > 25 * 1024 * 1024) {
        setResourceFileError(
          'File exceeds 25MB. For very large video or media files, paste an external link or YouTube/Vimeo URL.'
        );
        setResourceFileUploading(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        setResourceForm((prev) => {
          // If title is currently blank, auto-fill from filename
          const suggestedTitle =
            prev.title ||
            fileName
              .replace(/\.[^/.]+$/, '')
              .replace(/[-_]/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase());

          // If type is worksheet and file is PDF, keep it; if video, auto-set type to Video
          let suggestedType = prev.type;
          if (detectedType === 'video' && suggestedType !== 'Video') suggestedType = 'Video';
          if (detectedType === 'pdf' && !suggestedType) suggestedType = 'Worksheet';

          return {
            ...prev,
            title: suggestedTitle,
            type: suggestedType,
            category: suggestedType,
            fileUrl: dataUrl,
            fileName: fileName,
            fileType: detectedType,
            fileSize: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
            // If it's an image, also auto-set as thumbnail preview if empty
            imageUrl: detectedType === 'image' && !prev.imageUrl ? dataUrl : prev.imageUrl,
          };
        });
        setResourceFileUploading(false);
        showToast(`Uploaded ${detectedType.toUpperCase()} file: ${fileName}`);
      };

      reader.onerror = () => {
        setResourceFileError('Failed to read attached file.');
        setResourceFileUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (err) {
      console.error('File attachment error:', err);
      setResourceFileError('An error occurred during file upload.');
      setResourceFileUploading(false);
    }
  };

  // --- Form Updaters ---
  function updateProviderForm(field, value) {
    setProviderForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateResourceForm(field, value) {
    setResourceForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateTeamForm(field, value) {
    setTeamForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateSettingsForm(field, value) {
    setSettingsForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateCrisisForm(field, value) {
    setCrisisForm((prev) => ({ ...prev, [field]: value }));
  }

  // --- Issue / Section Management ---
  function handleAddNewIssue(nameToAdd) {
    const trimmed = (nameToAdd || newIssueName).trim();
    if (!trimmed) return;
    if (!issuesList.includes(trimmed)) {
      const updated = [...issuesList, trimmed];
      setIssuesList(updated);
      if (setIssues) setIssues(updated);
      localStorage.setItem('rapha-cares-issues', JSON.stringify(updated));
    }
    updateResourceForm('issue', trimmed);
    setNewIssueName('');
    setIsAddingNewIssue(false);
    showToast(`Issue section "${trimmed}" created!`);
  }

  function handleDeleteIssue(issueToDelete) {
    const hasResources = resources.some(
      (r) => (r.issue || '').toLowerCase() === issueToDelete.toLowerCase()
    );
    if (hasResources) {
      alert(`Cannot delete section "${issueToDelete}" because resources are currently assigned to it.`);
      return;
    }
    if (!confirm(`Are you sure you want to remove the section "${issueToDelete}"?`)) return;

    const updated = issuesList.filter((i) => i !== issueToDelete);
    setIssuesList(updated);
    if (setIssues) setIssues(updated);
    localStorage.setItem('rapha-cares-issues', JSON.stringify(updated));
    showToast(`Section "${issueToDelete}" removed.`);
  }

  // --- Resource Type Management ---
  function handleAddNewType(nameToAdd) {
    const trimmed = (nameToAdd || newTypeName).trim();
    if (!trimmed) return;
    if (!typesList.includes(trimmed)) {
      const updated = [...typesList, trimmed];
      setTypesList(updated);
      if (setResourceTypes) setResourceTypes(updated);
      localStorage.setItem('rapha-cares-resource-types', JSON.stringify(updated));
    }
    updateResourceForm('type', trimmed);
    updateResourceForm('category', trimmed);
    setNewTypeName('');
    setIsAddingNewType(false);
    showToast(`Resource type "${trimmed}" created!`);
  }

  function handleDeleteType(typeToDelete) {
    const hasResources = resources.some(
      (r) => (r.type || r.category || '').toLowerCase() === typeToDelete.toLowerCase()
    );
    if (hasResources) {
      alert(`Cannot delete type "${typeToDelete}" because resources are currently using it.`);
      return;
    }
    if (!confirm(`Are you sure you want to remove the resource type "${typeToDelete}"?`)) return;

    const updated = typesList.filter((t) => t !== typeToDelete);
    setTypesList(updated);
    if (setResourceTypes) setResourceTypes(updated);
    localStorage.setItem('rapha-cares-resource-types', JSON.stringify(updated));
    showToast(`Resource type "${typeToDelete}" removed.`);
  }

  // --- Save / Delete Resource (NO REQUIRED FIELDS) ---
  async function saveResource(e) {
    e.preventDefault();
    try {
      let finalIssue = resourceForm.issue;
      if (isAddingNewIssue && newIssueName.trim()) {
        finalIssue = newIssueName.trim();
        handleAddNewIssue(finalIssue);
      }

      let finalType = resourceForm.type || resourceForm.category || 'Worksheet';
      if (isAddingNewType && newTypeName.trim()) {
        finalType = newTypeName.trim();
        handleAddNewType(finalType);
      }

      // Title is flexible: fallback to filename or 'Untitled Resource' if left empty
      const finalTitle =
        resourceForm.title?.trim() || resourceForm.fileName || 'Untitled Resource';

      const payload = {
        ...resourceForm,
        title: finalTitle,
        issue: finalIssue || 'General',
        type: finalType,
        category: finalType,
      };

      if (isSupabaseConfigured()) {
        const dbPayload = {
          title: payload.title,
          author: payload.author || null,
          note: payload.note || payload.about || null,
          category: payload.category || payload.type || null,
          link_url: payload.linkUrl || null,
          button_label: payload.buttonLabel || null,
          image_url: payload.imageUrl || null,
          badge: payload.badge || null,
        };

        if (editingResourceId) {
          let { error } = await supabase
            .from('resources')
            .update(dbPayload)
            .eq('id', editingResourceId);

          if (error && error.message?.includes('column')) {
            const fb = {
              title: payload.title,
              author: payload.author || null,
              note: payload.note || payload.about || null,
              category: payload.category || null,
              link_url: payload.linkUrl || null,
            };
            const fbResult = await supabase.from('resources').update(fb).eq('id', editingResourceId);
            if (fbResult.error) throw fbResult.error;
          } else if (error) {
            throw error;
          }

          const updatedList = resources.map((r) =>
            r.id === editingResourceId ? { ...payload, id: editingResourceId } : r
          );
          setResources(updatedList);
          localStorage.setItem('rapha-cares-resources', JSON.stringify(updatedList));
        } else {
          let { data, error } = await supabase.from('resources').insert([dbPayload]).select();
          if (error && error.message?.includes('column')) {
            const fb = {
              title: payload.title,
              author: payload.author || null,
              note: payload.note || payload.about || null,
              category: payload.category || null,
              link_url: payload.linkUrl || null,
            };
            const fbResult = await supabase.from('resources').insert([fb]).select();
            if (fbResult.error) throw fbResult.error;
            data = fbResult.data;
          } else if (error) {
            throw error;
          }

          if (data && data[0]) {
            const newRes = {
              ...payload,
              id: data[0].id,
            };
            const updatedList = [...resources, newRes];
            setResources(updatedList);
            localStorage.setItem('rapha-cares-resources', JSON.stringify(updatedList));
          }
        }
      } else {
        // Local Mode
        const localId = editingResourceId ?? genId();
        const localPayload = { ...payload, id: localId };
        let updatedList;
        if (editingResourceId) {
          updatedList = resources.map((r) =>
            r.id === editingResourceId ? localPayload : r
          );
        } else {
          updatedList = [...resources, localPayload];
        }
        setResources(updatedList);
        localStorage.setItem('rapha-cares-resources', JSON.stringify(updatedList));
      }

      setResourceForm(EMPTY_RESOURCE);
      setEditingResourceId(null);
      setResourceFileError('');
      setIsAddingNewIssue(false);
      setIsAddingNewType(false);
      showToast(editingResourceId ? 'Resource updated successfully!' : 'Resource added successfully!');
    } catch (err) {
      console.error('Error saving resource:', err);
      alert('Failed to save resource. Please check your data connection or credentials.');
    }
  }

  function editResource(r) {
    setResourceForm({
      title: r.title || '',
      author: r.author || '',
      note: r.note || r.about || '',
      about: r.about || r.note || '',
      issue: r.issue || 'Anxiety',
      type: r.type || r.category || 'Worksheet',
      category: r.category || r.type || 'Worksheet',
      linkUrl: r.linkUrl || '',
      buttonLabel: r.buttonLabel || '',
      imageUrl: r.imageUrl || '',
      fileUrl: r.fileUrl || '',
      fileType: r.fileType || '',
      fileName: r.fileName || '',
      fileSize: r.fileSize || '',
      badge: r.badge || '',
    });
    setEditingResourceId(r.id);
    setResourceFileError('');
    setIsAddingNewIssue(false);
    setIsAddingNewType(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteResource(id) {
    if (!confirm('Are you sure you want to delete this resource?')) return;
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from('resources').delete().eq('id', id);
        if (error) throw error;
      }
      const updated = resources.filter((r) => r.id !== id);
      setResources(updated);
      localStorage.setItem('rapha-cares-resources', JSON.stringify(updated));
      if (editingResourceId === id) {
        setResourceForm(EMPTY_RESOURCE);
        setEditingResourceId(null);
      }
      showToast('Resource deleted.');
    } catch (err) {
      console.error('Error deleting resource:', err);
      alert('Failed to delete resource.');
    }
  }

  // --- Save / Delete Practitioner (PRICE IS NOT REQUIRED) ---
  async function saveProvider(e) {
    e.preventDefault();
    try {
      // Ensure name has at least a fallback
      const finalName = providerForm.name?.trim() || 'Practitioner';
      const payload = { ...providerForm, name: finalName };

      if (isSupabaseConfigured()) {
        const dbPayload = { ...payload };
        dbPayload.image_url = dbPayload.imageUrl;
        delete dbPayload.imageUrl;

        if (editingProviderId) {
          const { error } = await supabase
            .from('providers')
            .update(dbPayload)
            .eq('id', editingProviderId);
          if (error) throw error;

          const updatedPayload = { ...payload, id: editingProviderId };
          if (payload.role === 'Psychiatrist') {
            const upPsych = psychiatrists.map((p) =>
              p.id === editingProviderId ? updatedPayload : p
            );
            const upTherap = therapists.filter((p) => p.id !== editingProviderId);
            setPsychiatrists(upPsych);
            setTherapists(upTherap);
            localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(upPsych));
            localStorage.setItem('rapha-cares-therapists', JSON.stringify(upTherap));
          } else {
            const upTherap = therapists.map((p) =>
              p.id === editingProviderId ? updatedPayload : p
            );
            const upPsych = psychiatrists.filter((p) => p.id !== editingProviderId);
            setTherapists(upTherap);
            setPsychiatrists(upPsych);
            localStorage.setItem('rapha-cares-therapists', JSON.stringify(upTherap));
            localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(upPsych));
          }
        } else {
          const { data, error } = await supabase
            .from('providers')
            .insert([dbPayload])
            .select();
          if (error) throw error;
          if (data && data[0]) {
            const returned = { ...data[0], imageUrl: data[0].image_url };
            if (returned.role === 'Psychiatrist') {
              const upPsych = [...psychiatrists, returned];
              setPsychiatrists(upPsych);
              localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(upPsych));
            } else {
              const upTherap = [...therapists, returned];
              setTherapists(upTherap);
              localStorage.setItem('rapha-cares-therapists', JSON.stringify(upTherap));
            }
          }
        }
      } else {
        const localId = editingProviderId ?? genId();
        const localPayload = { ...payload, id: localId };
        if (payload.role === 'Psychiatrist') {
          const upPsych = editingProviderId
            ? psychiatrists.map((p) => (p.id === editingProviderId ? localPayload : p))
            : [...psychiatrists, localPayload];
          const upTherap = therapists.filter((p) => p.id !== editingProviderId);
          setPsychiatrists(upPsych);
          setTherapists(upTherap);
          localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(upPsych));
          localStorage.setItem('rapha-cares-therapists', JSON.stringify(upTherap));
        } else {
          const upTherap = editingProviderId
            ? therapists.map((p) => (p.id === editingProviderId ? localPayload : p))
            : [...therapists, localPayload];
          const upPsych = psychiatrists.filter((p) => p.id !== editingProviderId);
          setTherapists(upTherap);
          setPsychiatrists(upPsych);
          localStorage.setItem('rapha-cares-therapists', JSON.stringify(upTherap));
          localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(upPsych));
        }
      }

      setProviderForm(EMPTY_PROVIDER);
      setEditingProviderId(null);
      setShowUrlInput(false);
      setUploadError('');
      showToast(editingProviderId ? 'Practitioner updated!' : 'Practitioner added!');
    } catch (err) {
      console.error('Error saving provider:', err);
      alert('Failed to save provider.');
    }
  }

  function editProvider(p) {
    setProviderForm({
      name: p.name || '',
      role: p.role || 'Therapist',
      credentials: p.credentials || '',
      location: p.location || '',
      focus: p.focus || '',
      price: p.price || '',
      bio: p.bio || '',
      calendly: p.calendly || '',
      imageUrl: p.imageUrl || '',
    });
    setEditingProviderId(p.id);
    const hasExternalUrl =
      !!p.imageUrl &&
      (p.imageUrl.startsWith('http://') || p.imageUrl.startsWith('https://'));
    setShowUrlInput(hasExternalUrl);
    setUploadError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteProvider(id, role) {
    if (!confirm('Are you sure you want to delete this practitioner?')) return;
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from('providers').delete().eq('id', id);
        if (error) throw error;
      }

      if (role === 'Psychiatrist') {
        const up = psychiatrists.filter((p) => p.id !== id);
        setPsychiatrists(up);
        localStorage.setItem('rapha-cares-psychiatrists', JSON.stringify(up));
      } else {
        const up = therapists.filter((p) => p.id !== id);
        setTherapists(up);
        localStorage.setItem('rapha-cares-therapists', JSON.stringify(up));
      }
      if (editingProviderId === id) {
        setProviderForm(EMPTY_PROVIDER);
        setEditingProviderId(null);
      }
      showToast('Practitioner deleted.');
    } catch (err) {
      console.error('Error deleting provider:', err);
      alert('Failed to delete provider.');
    }
  }

  // --- Crisis Lines Management ---
  function saveCrisisLine(e) {
    e.preventDefault();
    const finalName = crisisForm.name?.trim() || 'Crisis Support Line';
    const id = editingCrisisId || `custom-${Date.now()}`;
    const payload = {
      ...crisisForm,
      id,
      name: finalName,
      region: crisisForm.region || 'National',
    };

    let updated;
    if (editingCrisisId) {
      updated = crisisList.map((c) => (c.id === editingCrisisId ? payload : c));
    } else {
      updated = [payload, ...crisisList];
    }

    setCrisisList(updated);
    if (setCrisisLines) setCrisisLines(updated);
    localStorage.setItem('rapha-cares-crisis-lines', JSON.stringify(updated));

    setCrisisForm(EMPTY_CRISIS_LINE);
    setEditingCrisisId(null);
    showToast(editingCrisisId ? 'Crisis line updated!' : 'New crisis line added to directory!');
  }

  function editCrisisLine(line) {
    setCrisisForm({ ...line });
    setEditingCrisisId(line.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function deleteCrisisLine(id) {
    if (!confirm('Are you sure you want to remove this crisis line?')) return;
    const updated = crisisList.filter((c) => c.id !== id);
    setCrisisList(updated);
    if (setCrisisLines) setCrisisLines(updated);
    localStorage.setItem('rapha-cares-crisis-lines', JSON.stringify(updated));
    if (editingCrisisId === id) {
      setCrisisForm(EMPTY_CRISIS_LINE);
      setEditingCrisisId(null);
    }
    showToast('Crisis line removed.');
  }

  function resetCrisisLinesToDefault() {
    if (
      !confirm(
        'Restore the official verified Canadian National and Provincial crisis lines directory?'
      )
    )
      return;
    setCrisisList(DEFAULT_CRISIS_LINES);
    if (setCrisisLines) setCrisisLines(DEFAULT_CRISIS_LINES);
    localStorage.setItem('rapha-cares-crisis-lines', JSON.stringify(DEFAULT_CRISIS_LINES));
    showToast('Directory reset to verified Canadian defaults.');
  }

  // --- Save / Delete Team Member ---
  async function saveTeamMember(e) {
    e.preventDefault();
    try {
      const payload = { ...teamForm };

      if (isSupabaseConfigured()) {
        const dbPayload = { ...payload };
        dbPayload.image_url = dbPayload.imageUrl;
        delete dbPayload.imageUrl;

        if (editingTeamId) {
          const { error } = await supabase
            .from('team_members')
            .update(dbPayload)
            .eq('id', editingTeamId);
          if (error) throw error;
          const up = team.map((t) =>
            t.id === editingTeamId ? { ...payload, id: editingTeamId } : t
          );
          setTeam(up);
          localStorage.setItem('rapha-cares-team', JSON.stringify(up));
        } else {
          const { data, error } = await supabase
            .from('team_members')
            .insert([dbPayload])
            .select();
          if (error) throw error;
          if (data && data[0]) {
            const up = [...team, { ...data[0], imageUrl: data[0].image_url }];
            setTeam(up);
            localStorage.setItem('rapha-cares-team', JSON.stringify(up));
          }
        }
      } else {
        const localId = editingTeamId ?? genId();
        const localPayload = { ...payload, id: localId };
        const up = editingTeamId
          ? team.map((t) => (t.id === editingTeamId ? localPayload : t))
          : [...team, localPayload];
        setTeam(up);
        localStorage.setItem('rapha-cares-team', JSON.stringify(up));
      }

      setTeamForm(EMPTY_TEAM_MEMBER);
      setEditingTeamId(null);
      setTeamShowUrlInput(false);
      setTeamUploadError('');
      showToast(editingTeamId ? 'Team member updated!' : 'Team member added!');
    } catch (err) {
      console.error('Error saving team member:', err);
      alert('Failed to save team member.');
    }
  }

  function editTeamMember(member) {
    setTeamForm({
      name: member.name,
      title: member.title,
      bio: member.bio,
      imageUrl: member.imageUrl || '',
    });
    setEditingTeamId(member.id);
    const hasExternalUrl =
      !!member.imageUrl &&
      (member.imageUrl.startsWith('http://') || member.imageUrl.startsWith('https://'));
    setTeamShowUrlInput(hasExternalUrl);
    setTeamUploadError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteTeamMember(id) {
    if (!confirm('Are you sure you want to delete this team member?')) return;
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from('team_members').delete().eq('id', id);
        if (error) throw error;
      }
      const up = team.filter((m) => m.id !== id);
      setTeam(up);
      localStorage.setItem('rapha-cares-team', JSON.stringify(up));
      if (editingTeamId === id) {
        setTeamForm(EMPTY_TEAM_MEMBER);
        setEditingTeamId(null);
      }
      showToast('Team member deleted.');
    } catch (err) {
      console.error('Error deleting team member:', err);
      alert('Failed to delete team member.');
    }
  }

  // --- Save Site Settings ---
  function handleSaveSettings(e) {
    e.preventDefault();
    if (setSiteSettings) {
      setSiteSettings(settingsForm);
    }
    localStorage.setItem('rapha-cares-settings', JSON.stringify(settingsForm));
    showToast('Site settings updated successfully!');
  }

  const allProviders = [...therapists, ...psychiatrists];

  // Filtered resources for Admin view
  const adminFilteredResources = useMemo(() => {
    return resources.filter((item) => {
      const matchesIssue =
        resourceIssueFilter === 'All' ||
        (item.issue || '').toLowerCase() === resourceIssueFilter.toLowerCase();
      const matchesType =
        resourceTypeFilter === 'All' ||
        (item.type || item.category || '').toLowerCase() === resourceTypeFilter.toLowerCase();

      const q = resourceSearch.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.author && item.author.toLowerCase().includes(q)) ||
        (item.note && item.note.toLowerCase().includes(q)) ||
        (item.about && item.about.toLowerCase().includes(q)) ||
        (item.issue && item.issue.toLowerCase().includes(q)) ||
        (item.type && item.type.toLowerCase().includes(q));

      return matchesIssue && matchesType && matchesQuery;
    });
  }, [resources, resourceIssueFilter, resourceTypeFilter, resourceSearch]);

  // Filtered crisis lines for Admin view
  const adminFilteredCrisisLines = useMemo(() => {
    return crisisList.filter((line) => {
      const matchesRegion =
        crisisRegionFilter === 'All' ||
        (line.region || '').toLowerCase() === crisisRegionFilter.toLowerCase();

      const q = crisisSearch.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (line.name && line.name.toLowerCase().includes(q)) ||
        (line.region && line.region.toLowerCase().includes(q)) ||
        (line.category && line.category.toLowerCase().includes(q)) ||
        (line.phone && line.phone.toLowerCase().includes(q)) ||
        (line.text && line.text.toLowerCase().includes(q));

      return matchesRegion && matchesQuery;
    });
  }, [crisisList, crisisRegionFilter, crisisSearch]);

  // Daily Scripture for today
  const todayScripture = getDailyVerse();

  // Render Login Card if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-stone-50 px-4 py-16">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-stone-100 bg-white p-8 shadow-xl shadow-stone-100/50 animate-fade-in">
          <div className="mb-6 text-center">
            <h1 className="font-display text-3xl font-semibold text-rc-terracotta-dark">
              Admin Access
            </h1>
            <p className="mt-2 text-sm text-stone-500">
              {isSupabaseConfigured()
                ? 'Sign in with your admin credentials.'
                : 'Running in local fallback mode.'}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {isSupabaseConfigured() && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  required
                  disabled={isLoading}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                required
                disabled={isLoading}
              />
            </div>

            {authError && (
              <p className="text-sm font-medium text-red-500" role="alert">
                {authError}
              </p>
            )}

            {!isSupabaseConfigured() && (
              <p className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-xl border border-amber-100 font-medium leading-relaxed">
                Supabase is not configured. Use the local password <strong>{ADMIN_PASS}</strong>. All changes are saved locally in your browser.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onBack}
                disabled={isLoading}
                className="btn-primary flex-1 bg-stone-100 text-stone-700 hover:bg-stone-200 hover:ring-stone-200 inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button type="submit" disabled={isLoading} className="btn-primary flex-1">
                {isLoading ? 'Unlocking...' : 'Unlock'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-rc-sand min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl font-semibold text-rc-terracotta-dark">
                Admin Control Center
              </h1>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                Live
              </span>
            </div>
            <p className="text-sm text-stone-500 mt-1">
              Logged in as{' '}
              <strong className="text-rc-terracotta">
                {isSupabaseConfigured()
                  ? session?.user?.email
                  : 'Founder / Administrator (Local Mode)'}
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-primary bg-white text-stone-700 hover:bg-stone-50 hover:ring-stone-200 border border-stone-200 shadow-sm inline-flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Site</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-primary bg-red-50 text-red-600 hover:text-red-700 hover:ring-red-100 border border-red-100"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {saveSuccessMessage && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-800 shadow-sm animate-fade-in">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{saveSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveSuccessMessage('')}
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('resources')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'resources'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Resources by Issue & Format</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'resources'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {resources.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('crisis')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'crisis'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <PhoneCall className="h-4 w-4" />
            <span>Crisis & Immediate Support</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'crisis'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {crisisList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('practitioners')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'practitioners'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            <span>Practitioners</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'practitioners'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {allProviders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'team'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Team Members</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'team'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {team.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('prayers')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'prayers'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <Heart className="h-4 w-4" />
            <span>Prayer Requests</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'prayers'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {prayers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all ${
              activeTab === 'settings'
                ? 'bg-rc-terracotta text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200/60'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Site Content & Daily Verse</span>
          </button>
        </div>

        {/* ===================== TAB 1: RESOURCES BY ISSUE & FORMAT ===================== */}
        {activeTab === 'resources' && (
          <div className="space-y-8 animate-fade-in">
            {/* 1. Quick Issue & Type Managers */}
            <div className="grid gap-6 sm:grid-cols-2">
              {/* Section / Issue Directory Manager */}
              <div className="section-arch-card p-5">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-stone-800">
                      Sections by Issue / Life Area
                    </h3>
                    <p className="text-xxs text-stone-500">
                      Create sections like Anxiety, Depression, Grief, Marriage, etc.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewIssue(!isAddingNewIssue)}
                    className="btn-primary-sm py-1 px-3 text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAddingNewIssue ? 'Close' : 'Add Section'}</span>
                  </button>
                </div>

                {isAddingNewIssue && (
                  <div className="my-3 flex gap-2 p-2.5 rounded-xl bg-rc-sand-warm/30 border border-rc-dusty/40">
                    <input
                      type="text"
                      placeholder="e.g. Grief, Marriage, Trauma..."
                      value={newIssueName}
                      onChange={(e) => setNewIssueName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewIssue();
                        }
                      }}
                      className="input-field text-xs flex-1"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleAddNewIssue()}
                      className="btn-primary-sm py-1 px-3 text-xs"
                    >
                      Save
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {availableIssues.map((issue) => {
                    const count = resources.filter(
                      (r) => (r.issue || '').toLowerCase() === issue.toLowerCase()
                    ).length;
                    const canDelete = count === 0;

                    return (
                      <span
                        key={issue}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200/80 px-2.5 py-0.5 text-xs text-stone-700 shadow-2xs"
                      >
                        <span className="font-semibold">{issue}</span>
                        <span className="text-stone-400 text-xxs">({count})</span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteIssue(issue)}
                            className="text-stone-400 hover:text-red-500 ml-0.5"
                            title="Remove unused section"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Resource Types / Formats Directory Manager */}
              <div className="section-arch-card p-5">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-stone-800">
                      Resource Formats & Types
                    </h3>
                    <p className="text-xxs text-stone-500">
                      Add any custom type (e.g. Worksheets, Videos, Books) yourself anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewType(!isAddingNewType)}
                    className="btn-primary-sm py-1 px-3 text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAddingNewType ? 'Close' : 'Add Type'}</span>
                  </button>
                </div>

                {isAddingNewType && (
                  <div className="my-3 flex gap-2 p-2.5 rounded-xl bg-rc-sand-warm/30 border border-rc-dusty/40">
                    <input
                      type="text"
                      placeholder="e.g. Worksheet, Audio Guide, Study Plan..."
                      value={newTypeName}
                      onChange={(e) => setNewTypeName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewType();
                        }
                      }}
                      className="input-field text-xs flex-1"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleAddNewType()}
                      className="btn-primary-sm py-1 px-3 text-xs"
                    >
                      Save
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {availableTypes.map((type) => {
                    const count = resources.filter(
                      (r) =>
                        (r.type || r.category || '').toLowerCase() === type.toLowerCase()
                    ).length;
                    const canDelete = count === 0;

                    return (
                      <span
                        key={type}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200/80 px-2.5 py-0.5 text-xs text-stone-700 shadow-2xs"
                      >
                        {getCategoryIcon(type, 'h-3 w-3 text-rc-terracotta')}
                        <span className="font-semibold">{type}</span>
                        <span className="text-stone-400 text-xxs">({count})</span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteType(type)}
                            className="text-stone-400 hover:text-red-500 ml-0.5"
                            title="Remove unused type"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Add / Edit Resource Form (NO REQUIRED FIELDS) */}
            <section className="section-arch-card overflow-hidden">
              <div className="arch-header flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl text-rc-terracotta-dark">
                    {editingResourceId ? 'Edit Resource' : 'Upload & Create New Resource'}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    None of the fields are required. You can upload PDFs, JPEGs, videos, or links freely.
                  </p>
                </div>
                {editingResourceId && (
                  <button
                    type="button"
                    onClick={() => {
                      setResourceForm(EMPTY_RESOURCE);
                      setEditingResourceId(null);
                      setResourceFileError('');
                    }}
                    className="text-xs font-semibold text-stone-600 hover:text-stone-800 bg-white/80 px-3 py-1.5 rounded-full border border-stone-200"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={saveResource} className="grid gap-5 px-6 pb-6 pt-4 sm:grid-cols-2">
                {/* Issue Section Dropdown */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Section by Issue / Life Area
                  </label>
                  <select
                    value={resourceForm.issue || 'Anxiety'}
                    onChange={(e) => updateResourceForm('issue', e.target.value)}
                    className="input-field"
                  >
                    {availableIssues.map((issue) => (
                      <option key={issue} value={issue}>
                        {issue}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Resource Format / Type Dropdown */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Resource Type / Format
                  </label>
                  <select
                    value={resourceForm.type || resourceForm.category || 'Worksheet'}
                    onChange={(e) => {
                      updateResourceForm('type', e.target.value);
                      updateResourceForm('category', e.target.value);
                    }}
                    className="input-field"
                  >
                    {availableTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title (Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Resource Title
                  </label>
                  <input
                    placeholder="e.g. Grounding Worksheet, Try Softer, Hope in Hard Places"
                    value={resourceForm.title}
                    onChange={(e) => updateResourceForm('title', e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Author / Creator (Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Author / Speaker / Creator
                  </label>
                  <input
                    placeholder="e.g. Aundi Kolber, Tim Keller, Rapha Team"
                    value={resourceForm.author}
                    onChange={(e) => updateResourceForm('author', e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Description / Note (Optional) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Description / About this Resource
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief description or reflections on why this resource helps..."
                    value={resourceForm.note || resourceForm.about || ''}
                    onChange={(e) => {
                      updateResourceForm('note', e.target.value);
                      updateResourceForm('about', e.target.value);
                    }}
                    className="input-field"
                  />
                </div>

                {/* External Link URL (Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    External Link or Video URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://... (Amazon, YouTube, Spotify, Google Drive)"
                    value={resourceForm.linkUrl}
                    onChange={(e) => updateResourceForm('linkUrl', e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Badge / Tag (Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Badge / Tag (Optional)
                  </label>
                  <input
                    placeholder="e.g. Free Printable, Recommended, Featured"
                    value={resourceForm.badge}
                    onChange={(e) => updateResourceForm('badge', e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* MULTI-FORMAT FILE UPLOADER (PDF, JPEG, VIDEO) */}
                <div className="sm:col-span-2 space-y-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700">
                      Attach File: PDF, JPEG / Graphic, or Video
                    </label>
                    <span className="text-xxs text-stone-400">PDF, JPG, PNG, WEBP, MP4, WEBM</span>
                  </div>

                  {resourceForm.fileUrl ? (
                    <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center border border-emerald-200 shadow-2xs shrink-0">
                          {resourceForm.fileType === 'pdf' ? (
                            <FileText className="h-5 w-5 text-red-600" />
                          ) : resourceForm.fileType === 'video' ? (
                            <Video className="h-5 w-5 text-blue-600" />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-emerald-600" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-800 truncate">
                            {resourceForm.fileName || 'Attached file'}
                          </p>
                          <p className="text-xs text-stone-500">
                            Format:{' '}
                            <strong className="uppercase text-emerald-700">
                              {resourceForm.fileType}
                            </strong>
                            {resourceForm.fileSize && ` • ${resourceForm.fileSize}`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          updateResourceForm('fileUrl', '');
                          updateResourceForm('fileName', '');
                          updateResourceForm('fileType', '');
                          updateResourceForm('fileSize', '');
                        }}
                        className="text-xs font-semibold text-red-600 hover:text-red-800 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        Remove File
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="resource-document-upload"
                      onDragOver={(e) => {
                        e.preventDefault();
                        setResourceFileDragging(true);
                      }}
                      onDragLeave={() => setResourceFileDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setResourceFileDragging(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleResourceAttachment(file);
                      }}
                      className={`flex justify-center rounded-2xl border-2 border-dashed p-6 cursor-pointer transition-all duration-300 ${
                        resourceFileDragging
                          ? 'border-rc-terracotta bg-rc-sand-warm/30'
                          : 'border-stone-300 bg-white hover:border-rc-terracotta hover:bg-stone-50/50'
                      }`}
                    >
                      <div className="space-y-1.5 text-center pointer-events-none">
                        <div className="flex justify-center gap-2 text-stone-400">
                          <FileText className="h-7 w-7 text-red-500" />
                          <ImageIcon className="h-7 w-7 text-emerald-500" />
                          <Video className="h-7 w-7 text-blue-500" />
                        </div>
                        <div className="text-sm text-stone-700">
                          <span className="font-semibold text-rc-terracotta">
                            Click to upload PDF, Image, or Video
                          </span>
                          <span className="pl-1">or drag and drop</span>
                        </div>
                        <p className="text-xxs text-stone-500">
                          Supports printable worksheets (PDF), infographics/diagrams (JPG, PNG), and video clips (MP4)
                        </p>
                      </div>

                      <input
                        id="resource-document-upload"
                        type="file"
                        accept=".pdf,image/*,video/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleResourceAttachment(file);
                        }}
                        disabled={resourceFileUploading}
                      />
                    </label>
                  )}

                  {resourceFileError && (
                    <p className="text-xs text-red-500 font-medium">{resourceFileError}</p>
                  )}
                  {resourceFileUploading && (
                    <p className="text-xs text-rc-terracotta font-medium animate-pulse">
                      Uploading and preparing file...
                    </p>
                  )}
                </div>

                {/* Optional Cover Thumbnail */}
                <div className="sm:col-span-2 space-y-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Cover Thumbnail Photo (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setResourceShowCoverUrl(!resourceShowCoverUrl)}
                      className="text-xxs text-rc-terracotta hover:underline font-medium"
                    >
                      {resourceShowCoverUrl ? 'Upload image file instead' : 'Or paste image URL link'}
                    </button>
                  </div>

                  {resourceForm.imageUrl && !resourceShowCoverUrl ? (
                    <div className="flex items-center gap-4 p-3 rounded-xl border border-stone-200 bg-stone-50/50">
                      <img
                        src={resourceForm.imageUrl}
                        alt="Preview"
                        className="h-16 w-24 rounded-lg object-cover shadow-sm bg-white border border-stone-200"
                      />
                      <button
                        type="button"
                        onClick={() => updateResourceForm('imageUrl', '')}
                        className="text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        Remove Cover
                      </button>
                    </div>
                  ) : resourceShowCoverUrl ? (
                    <input
                      type="url"
                      placeholder="https://example.com/cover.jpg"
                      value={resourceForm.imageUrl}
                      onChange={(e) => updateResourceForm('imageUrl', e.target.value)}
                      className="input-field text-xs"
                    />
                  ) : (
                    <label
                      htmlFor="resource-cover-upload"
                      className="flex justify-center rounded-xl border border-dashed border-stone-300 bg-white p-3 cursor-pointer hover:bg-stone-50 text-xs text-stone-500"
                    >
                      <span>Upload optional cover image thumbnail (JPG, PNG)</span>
                      <input
                        id="resource-cover-upload"
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) await processImageFile(file, 'resource');
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-3 sm:col-span-2 pt-2">
                  <button type="submit" className="btn-primary flex-1 sm:flex-initial">
                    {editingResourceId ? 'Save Changes' : 'Publish Resource'}
                  </button>
                  {editingResourceId && (
                    <button
                      type="button"
                      onClick={() => {
                        setResourceForm(EMPTY_RESOURCE);
                        setEditingResourceId(null);
                      }}
                      className="btn-primary bg-stone-300 text-stone-700 hover:bg-stone-400 hover:ring-stone-400"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* 3. Active Resources List */}
            <section className="section-arch-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4 mb-4">
                <div>
                  <h2 className="font-display text-xl text-rc-terracotta-dark">
                    Active Resources Directory ({resources.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Filter by issue, format, or search keywords.
                  </p>
                </div>

                {/* Filter and Search controls */}
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search title, author..."
                      value={resourceSearch}
                      onChange={(e) => setResourceSearch(e.target.value)}
                      className="input-field py-1.5 pl-8 pr-3 text-xs"
                    />
                  </div>

                  <select
                    value={resourceIssueFilter}
                    onChange={(e) => setResourceIssueFilter(e.target.value)}
                    className="input-field py-1.5 text-xs w-auto font-medium"
                  >
                    <option value="All">All Issues</option>
                    {availableIssues.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>

                  <select
                    value={resourceTypeFilter}
                    onChange={(e) => setResourceTypeFilter(e.target.value)}
                    className="input-field py-1.5 text-xs w-auto font-medium"
                  >
                    <option value="All">All Formats</option>
                    {availableTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {adminFilteredResources.length === 0 ? (
                <div className="text-center py-8 text-stone-500 text-sm">
                  No resources match the selected filters.
                </div>
              ) : (
                <ul className="space-y-3">
                  {adminFilteredResources.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-100 bg-rc-sand/30 p-4 transition-colors hover:bg-rc-sand/50"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {r.imageUrl ? (
                          <img
                            src={r.imageUrl}
                            alt=""
                            className="h-12 w-12 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-stone-200 shadow-2xs shrink-0">
                            {getCategoryIcon(r.type || r.category, 'h-5 w-5 text-rc-terracotta')}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-semibold text-stone-800 text-sm truncate">
                              {r.title || 'Untitled Resource'}
                            </h4>

                            {r.issue && (
                              <span className="inline-flex items-center rounded-md bg-stone-200/80 px-2 py-0.5 text-xxs font-bold text-stone-800">
                                {r.issue}
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF6F0] border border-[#EAE3D6] px-2 py-0.5 text-xxs font-semibold text-rc-forest-dark">
                              {r.type || r.category || 'Resource'}
                            </span>

                            {r.fileType && (
                              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-xxs font-bold uppercase">
                                {r.fileType}
                              </span>
                            )}

                            {r.badge && (
                              <span className="rounded-full bg-rc-terracotta/10 px-2 py-0.5 text-xxs font-bold text-rc-terracotta">
                                {r.badge}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            {r.author ? `by ${r.author} — ` : ''}
                            {r.note || r.about || 'No description entered'}
                          </p>

                          {r.fileName && (
                            <p className="text-xxs text-stone-400 font-mono mt-0.5">
                              File: {r.fileName}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editResource(r)}
                          className="btn-primary-sm py-1.5 px-3 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteResource(r.id)}
                          className="btn-primary-sm bg-red-400 hover:text-red-600 hover:ring-red-400 py-1.5 px-3 text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* ===================== TAB 2: CRISIS & IMMEDIATE SUPPORT DIRECTORY ===================== */}
        {activeTab === 'crisis' && (
          <div className="space-y-8 animate-fade-in">
            {/* Top Info Banner */}
            <div className="section-arch-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-stone-800">
                  Canadian Emergency & Crisis Directory
                </h3>
                <p className="text-xs text-stone-500 mt-1 max-w-2xl">
                  Manage the verified crisis hotlines, text lines, and emergency numbers available to visitors anywhere in Canada.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={resetCrisisLinesToDefault}
                  className="rounded-xl border border-stone-300 hover:border-rc-terracotta bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:text-rc-terracotta inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore Verified Canadian List</span>
                </button>
              </div>
            </div>

            {/* Add / Edit Crisis Line Form */}
            <section className="section-arch-card overflow-hidden">
              <div className="arch-header flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl text-rc-terracotta-dark">
                    {editingCrisisId ? 'Edit Crisis Hotline' : 'Add New Support / Crisis Line'}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Add provincial or national emergency numbers as resources grow.
                  </p>
                </div>
                {editingCrisisId && (
                  <button
                    type="button"
                    onClick={() => {
                      setCrisisForm(EMPTY_CRISIS_LINE);
                      setEditingCrisisId(null);
                    }}
                    className="text-xs font-semibold text-stone-600 bg-white/80 px-3 py-1.5 rounded-full border border-stone-200"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={saveCrisisLine} className="grid gap-4 px-6 pb-6 pt-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Hotline / Service Name
                  </label>
                  <input
                    placeholder="e.g. 988 Suicide Crisis Helpline, Salal Support Centre"
                    value={crisisForm.name}
                    onChange={(e) => updateCrisisForm('name', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Province / Territory or Scope
                  </label>
                  <select
                    value={crisisForm.region}
                    onChange={(e) => updateCrisisForm('region', e.target.value)}
                    className="input-field"
                  >
                    {CANADIAN_REGIONS.filter((r) => r !== 'All Regions').map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Category / Focus
                  </label>
                  <input
                    placeholder="e.g. Suicide & Emotional Crisis, Domestic Violence, Youth"
                    value={crisisForm.category}
                    onChange={(e) => updateCrisisForm('category', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Phone Number
                  </label>
                  <input
                    placeholder="e.g. 988 or 1-800-668-6868"
                    value={crisisForm.phone}
                    onChange={(e) => updateCrisisForm('phone', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Alternate Phone (Optional)
                  </label>
                  <input
                    placeholder="e.g. 1-833-456-4566"
                    value={crisisForm.altPhone || ''}
                    onChange={(e) => updateCrisisForm('altPhone', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Text / SMS Number (Optional)
                  </label>
                  <input
                    placeholder="e.g. 686868 or 310-1818"
                    value={crisisForm.text || ''}
                    onChange={(e) => updateCrisisForm('text', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Hours / Availability
                  </label>
                  <input
                    placeholder="e.g. 24/7 or 9:00 AM – 9:00 PM daily"
                    value={crisisForm.hours || '24/7'}
                    onChange={(e) => updateCrisisForm('hours', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Languages Supported
                  </label>
                  <input
                    placeholder="e.g. English and French, 200+ languages"
                    value={crisisForm.languages || 'English and French'}
                    onChange={(e) => updateCrisisForm('languages', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    SMS Texting Instructions (Optional)
                  </label>
                  <input
                    placeholder="e.g. Text CONNECT to 686868"
                    value={crisisForm.textInstruction || ''}
                    onChange={(e) => updateCrisisForm('textInstruction', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Description & Service Overview
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief description of who this helpline supports..."
                    value={crisisForm.description || ''}
                    onChange={(e) => updateCrisisForm('description', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Verified Source
                  </label>
                  <input
                    placeholder="e.g. 988.ca, Health Canada, gov.bc.ca"
                    value={crisisForm.verified || ''}
                    onChange={(e) => updateCrisisForm('verified', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-stone-700">
                    <input
                      type="checkbox"
                      checked={crisisForm.urgent}
                      onChange={(e) => updateCrisisForm('urgent', e.target.checked)}
                      className="rounded border-stone-300 text-red-600 focus:ring-red-500"
                    />
                    <span>Highlight as Emergency / Urgent at top of modal</span>
                  </label>
                </div>

                <div className="flex gap-3 sm:col-span-2 pt-2">
                  <button type="submit" className="btn-primary">
                    {editingCrisisId ? 'Save Changes' : 'Add to Directory'}
                  </button>
                  {editingCrisisId && (
                    <button
                      type="button"
                      onClick={() => {
                        setCrisisForm(EMPTY_CRISIS_LINE);
                        setEditingCrisisId(null);
                      }}
                      className="btn-primary bg-stone-300 text-stone-700 hover:bg-stone-400"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* Crisis Directory Table */}
            <section className="section-arch-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4 mb-4">
                <div>
                  <h2 className="font-display text-xl text-rc-terracotta-dark">
                    Active Crisis Directory ({crisisList.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Filter by region or search hotlines.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search crisis lines..."
                      value={crisisSearch}
                      onChange={(e) => setCrisisSearch(e.target.value)}
                      className="input-field py-1.5 pl-8 pr-3 text-xs"
                    />
                  </div>

                  <select
                    value={crisisRegionFilter}
                    onChange={(e) => setCrisisRegionFilter(e.target.value)}
                    className="input-field py-1.5 text-xs w-auto font-medium"
                  >
                    {CANADIAN_REGIONS.map((r) => (
                      <option key={r} value={r === 'All Regions' ? 'All' : r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ul className="space-y-3">
                {adminFilteredCrisisLines.map((line) => (
                  <li
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-100 bg-rc-sand/30 p-4 transition-colors hover:bg-rc-sand/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-800 text-sm">
                          {line.name}
                        </span>
                        <span className="rounded-md bg-[#FAF6F0] border border-[#EAE3D6] px-2 py-0.5 text-xxs font-bold uppercase text-[#1E2B25]">
                          {line.region}
                        </span>
                        {line.category && (
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xxs font-medium text-stone-600">
                            {line.category}
                          </span>
                        )}
                        {line.urgent && (
                          <span className="rounded-full bg-red-100 text-red-800 px-2 py-0.5 text-xxs font-bold">
                            Urgent
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-600 mt-1 truncate">
                        {line.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-stone-500">
                        {line.phone && (
                          <span className="font-semibold text-rc-terracotta">
                            Tel: {line.phone}
                          </span>
                        )}
                        {line.text && (
                          <span className="font-semibold text-[#1D3B33]">
                            SMS: {line.text}
                          </span>
                        )}
                        {line.hours && <span>• {line.hours}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => editCrisisLine(line)}
                        className="btn-primary-sm py-1 px-3 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCrisisLine(line.id)}
                        className="btn-primary-sm bg-red-400 hover:text-red-600 hover:ring-red-400 py-1 px-3 text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* ===================== TAB 3: PRACTITIONERS (PRICE OPTIONAL) ===================== */}
        {activeTab === 'practitioners' && (
          <div className="space-y-8 animate-fade-in">
            {/* Provider form */}
            <section className="section-arch-card overflow-hidden">
              <div className="arch-header flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl text-rc-terracotta-dark">
                    {editingProviderId ? 'Edit Practitioner' : 'Add Practitioner'}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Price is completely optional. You can add therapists without a price or with price ranges.
                  </p>
                </div>
                {editingProviderId && (
                  <button
                    type="button"
                    onClick={() => {
                      setProviderForm(EMPTY_PROVIDER);
                      setEditingProviderId(null);
                      setShowUrlInput(false);
                      setUploadError('');
                    }}
                    className="text-xs font-semibold text-stone-600 bg-white/80 px-3 py-1.5 rounded-full border border-stone-200"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={saveProvider} className="grid gap-4 px-6 pb-6 pt-2 sm:grid-cols-2">
                <input
                  placeholder="Name (e.g. Dr. Sarah Mitchell)"
                  value={providerForm.name}
                  onChange={(e) => updateProviderForm('name', e.target.value)}
                  className="input-field"
                />
                <select
                  value={providerForm.role}
                  onChange={(e) => updateProviderForm('role', e.target.value)}
                  className="input-field"
                >
                  <option value="Therapist">Therapist</option>
                  <option value="Psychiatrist">Psychiatrist</option>
                </select>

                <input
                  placeholder="Credentials (e.g. PhD, LMFT, MD)"
                  value={providerForm.credentials}
                  onChange={(e) => updateProviderForm('credentials', e.target.value)}
                  className="input-field"
                />

                <input
                  placeholder="Location (e.g. Austin, TX · Telehealth available)"
                  value={providerForm.location}
                  onChange={(e) => updateProviderForm('location', e.target.value)}
                  className="input-field"
                />

                <input
                  placeholder="Areas of focus (e.g. Anxiety, grief, faith integration)"
                  value={providerForm.focus}
                  onChange={(e) => updateProviderForm('focus', e.target.value)}
                  className="input-field sm:col-span-2"
                />

                {/* Price (Strictly Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Price / Fee Range (Optional)
                  </label>
                  <input
                    placeholder="e.g. $140 / session, Sliding scale, or leave blank"
                    value={providerForm.price}
                    onChange={(e) => updateProviderForm('price', e.target.value)}
                    className="input-field"
                  />
                  <p className="text-xxs text-stone-400 mt-1">
                    Leave empty if price varies or is discussed during consultation.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Website or Booking Link
                  </label>
                  <input
                    placeholder="https://calendly.com/... or website"
                    value={providerForm.calendly}
                    onChange={(e) => updateProviderForm('calendly', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Practitioner Photo
                  </label>

                  {providerForm.imageUrl ? (
                    <div className="flex items-center gap-4 p-4 rounded-xl border border-stone-200 bg-stone-50/50">
                      <img
                        src={providerForm.imageUrl}
                        alt="Preview"
                        className="h-20 w-20 rounded-xl object-cover shadow-sm bg-white border border-stone-100"
                      />
                      <button
                        type="button"
                        onClick={() => updateProviderForm('imageUrl', '')}
                        className="text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        Remove Photo
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="provider-file-upload"
                      className="flex justify-center rounded-xl border-2 border-dashed border-stone-300 bg-white p-6 cursor-pointer hover:border-rc-terracotta hover:bg-stone-50"
                    >
                      <div className="space-y-1 text-center pointer-events-none">
                        <span className="text-sm font-semibold text-rc-terracotta">
                          Upload practitioner headshot
                        </span>
                        <p className="text-xs text-stone-500">PNG, JPG, WEBP</p>
                      </div>
                      <input
                        id="provider-file-upload"
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) await processImageFile(file, 'provider');
                        }}
                      />
                    </label>
                  )}
                </div>

                <textarea
                  placeholder="Practitioner bio and approach..."
                  value={providerForm.bio}
                  onChange={(e) => updateProviderForm('bio', e.target.value)}
                  className="input-field sm:col-span-2"
                  rows={3}
                />

                <div className="flex gap-3 sm:col-span-2">
                  <button type="submit" className="btn-primary">
                    {editingProviderId ? 'Save Changes' : 'Add Practitioner'}
                  </button>
                  {editingProviderId && (
                    <button
                      type="button"
                      onClick={() => {
                        setProviderForm(EMPTY_PROVIDER);
                        setEditingProviderId(null);
                        setShowUrlInput(false);
                      }}
                      className="btn-primary bg-stone-400 hover:text-stone-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* Practitioner list */}
            <section className="section-arch-card p-6">
              <h2 className="mb-4 font-display text-xl text-rc-terracotta-dark">
                Active Practitioners ({allProviders.length})
              </h2>
              <ul className="space-y-3">
                {allProviders.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-100 bg-rc-sand/40 px-4 py-3"
                  >
                    <div>
                      <span className="font-medium text-stone-800">{p.name}</span>
                      <span className="ml-2 text-xs uppercase tracking-wider text-rc-terracotta-muted">
                        {p.role}
                      </span>
                      {p.price && (
                        <span className="ml-2 text-xs font-semibold text-stone-600">
                          ({p.price})
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => editProvider(p)}
                        className="btn-primary-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProvider(p.id, p.role)}
                        className="btn-primary-sm bg-red-400 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* ===================== TAB 4: TEAM MEMBERS ===================== */}
        {activeTab === 'team' && (
          <div className="space-y-8 animate-fade-in">
            <section className="section-arch-card overflow-hidden">
              <div className="arch-header flex items-center justify-between">
                <h2 className="font-display text-xl text-rc-terracotta-dark">
                  {editingTeamId ? 'Edit Team Member' : 'Add Team Member'}
                </h2>
                {editingTeamId && (
                  <button
                    type="button"
                    onClick={() => {
                      setTeamForm(EMPTY_TEAM_MEMBER);
                      setEditingTeamId(null);
                      setTeamShowUrlInput(false);
                    }}
                    className="text-xs font-semibold text-stone-600 bg-white/80 px-3 py-1.5 rounded-full border border-stone-200"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={saveTeamMember} className="grid gap-4 px-6 pb-6 pt-2 sm:grid-cols-2">
                <input
                  placeholder="Name"
                  value={teamForm.name}
                  onChange={(e) => updateTeamForm('name', e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Title (e.g. Founder, Pastoral Care)"
                  value={teamForm.title}
                  onChange={(e) => updateTeamForm('title', e.target.value)}
                  className="input-field"
                />
                <textarea
                  placeholder="Short bio"
                  value={teamForm.bio}
                  onChange={(e) => updateTeamForm('bio', e.target.value)}
                  className="input-field sm:col-span-2"
                  rows={2}
                />

                <div className="flex gap-3 sm:col-span-2">
                  <button type="submit" className="btn-primary">
                    {editingTeamId ? 'Save Changes' : 'Add Team Member'}
                  </button>
                </div>
              </form>
            </section>

            <section className="section-arch-card p-6">
              <h2 className="mb-4 font-display text-xl text-rc-terracotta-dark">
                Team Directory ({team.length})
              </h2>
              <ul className="space-y-3">
                {team.map((member) => (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-100 bg-rc-sand/40 px-4 py-3"
                  >
                    <div>
                      <span className="font-medium text-stone-800">{member.name}</span>
                      <span className="ml-2 text-xs text-rc-terracotta">{member.title}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => editTeamMember(member)}
                        className="btn-primary-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTeamMember(member.id)}
                        className="btn-primary-sm bg-red-400 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* ===================== TAB 5: PRAYER REQUESTS ===================== */}
        {activeTab === 'prayers' && (
          <div className="animate-fade-in">
            <BookingLog prayers={prayers} onDelete={() => {}} />
          </div>
        )}

        {/* ===================== TAB 6: SITE CONTENT & DAILY SCRIPTURE ===================== */}
        {activeTab === 'settings' && (
          <div className="space-y-8 animate-fade-in">
            {/* Daily Scripture Rotator Card */}
            <div className="section-arch-card p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-rc-terracotta" />
                  <h3 className="font-display text-lg font-semibold text-stone-800">
                    Daily Bible Verse on Founder Section
                  </h3>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Rotates automatically daily
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#1D3B33] text-white">
                <p className="text-[10px] uppercase font-bold tracking-widest text-[#DDA17B]">
                  TODAY&apos;S SCRIPTURE PREVIEW
                </p>
                <p className="mt-1 font-serif italic text-base text-white/95 leading-relaxed">
                  &ldquo;
                  {settingsForm.customDailyVerseText || todayScripture.text}
                  &rdquo;
                </p>
                <p className="mt-2 text-xs font-semibold text-[#DDA17B]">
                  — {settingsForm.customDailyVerseRef || todayScripture.reference}
                </p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xxs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Custom Daily Verse Text (Optional Override)
                  </label>
                  <input
                    type="text"
                    placeholder="Leave empty to use automatic daily rotator"
                    value={settingsForm.customDailyVerseText || ''}
                    onChange={(e) => updateSettingsForm('customDailyVerseText', e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xxs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Custom Verse Scripture Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Psalm 34:18"
                    value={settingsForm.customDailyVerseRef || ''}
                    onChange={(e) => updateSettingsForm('customDailyVerseRef', e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Site Content Form */}
            <section className="section-arch-card overflow-hidden">
              <div className="arch-header">
                <h2 className="font-display text-xl text-rc-terracotta-dark">
                  Global Site Content & Settings
                </h2>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-6 p-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Homepage Hero Tagline
                  </label>
                  <textarea
                    rows={2}
                    value={settingsForm.tagline}
                    onChange={(e) => updateSettingsForm('tagline', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                      Live Prayer Call Booking Link
                    </label>
                    <input
                      type="url"
                      value={settingsForm.prayerCallUrl}
                      onChange={(e) => updateSettingsForm('prayerCallUrl', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                      Peer Support Booking Link
                    </label>
                    <input
                      type="url"
                      value={settingsForm.peerSupportUrl}
                      onChange={(e) => updateSettingsForm('peerSupportUrl', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button type="submit" className="btn-primary">
                    Save Site Settings
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
