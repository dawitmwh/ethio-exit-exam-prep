import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import {
  Book,
  Plus,
  Loader2,
  Sparkles,
  Layers,
  Clock,
  Trash2,
  X,
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { toast } from 'sonner';

interface ExamBookRow {
  id: number;
  title: string;
  category: string;
  description?: string;
  competencies_count?: number;
}

interface CompetencyRow {
  id: number;
  name: string;
  book_id?: number;
  book_title?: string;
  duration_minutes: number;
  question_count?: number;
}

const CATEGORY_OPTIONS = [
  { value: 'MGMT', label: 'Management' },
  { value: 'MMGMT', label: 'Marketing' },
  { value: 'ACC', label: 'Accounting and Finance' },
];

export function MasterLibrary() {
  const [books, setBooks] = useState<ExamBookRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'MGMT',
    description: '',
  });

  // Competency panel for selected book
  const [activeBook, setActiveBook] = useState<ExamBookRow | null>(null);
  const [modules, setModules] = useState<CompetencyRow[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [moduleForm, setModuleForm] = useState({
    name: '',
    duration_minutes: 60,
  });
  const [moduleSubmitting, setModuleSubmitting] = useState(false);

  useEffect(() => {
    fetchLibrary();
  }, []);

  const fetchLibrary = async () => {
    try {
      const res = await apiClient.get('/owner/books/');
      const raw = res.data;
      setBooks(Array.isArray(raw) ? raw : raw?.results || []);
    } catch {
      toast.error('Unauthorized Access');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.post('/owner/books/', formData);
      toast.success('New Exam Book published');
      setIsBookDialogOpen(false);
      setFormData({ title: '', category: 'MGMT', description: '' });
      fetchLibrary();
    } catch {
      toast.error('Failed to publish book');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openManageContent = async (book: ExamBookRow) => {
    setActiveBook(book);
    setModuleForm({ name: '', duration_minutes: 60 });
    setModulesLoading(true);
    try {
      const res = await apiClient.get(
        `/owner/master-competencies/?book=${book.id}`
      );
      const raw = res.data;
      setModules(Array.isArray(raw) ? raw : raw?.results || []);
    } catch {
      toast.error('Failed to load competency areas');
      setModules([]);
    } finally {
      setModulesLoading(false);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook) return;
    if (!moduleForm.name.trim()) {
      toast.error('Module name is required');
      return;
    }
    setModuleSubmitting(true);
    try {
      const res = await apiClient.post('/owner/master-competencies/', {
        name: moduleForm.name.trim(),
        book: activeBook.id,
        duration_minutes: Number(moduleForm.duration_minutes) || 60,
      });
      setModules((prev) => [...prev, res.data]);
      setModuleForm({ name: '', duration_minutes: 60 });
      toast.success('Competency area added');
      fetchLibrary(); // refresh module counts
    } catch (err: any) {
      const msg =
        err?.response?.data?.name?.[0] ||
        err?.response?.data?.error ||
        'Failed to add competency area';
      toast.error(msg);
    } finally {
      setModuleSubmitting(false);
    }
  };

  const handleDeleteModule = async (id: number) => {
    if (!confirm('Delete this competency area? Questions under it may be affected.')) {
      return;
    }
    try {
      await apiClient.delete(`/owner/master-competencies/${id}/`);
      setModules((prev) => prev.filter((m) => m.id !== id));
      toast.success('Competency area removed');
      fetchLibrary();
    } catch {
      toast.error('Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen app-canvas p-6 md:p-12 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em] mb-2">
            Content Division
          </p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">
            Master <span className="text-emerald-600">Library.</span>
          </h1>
          <p className="text-slate-600 mt-2 text-sm font-medium max-w-xl">
            Create national Exam Books, then add Competency Areas (modules) under
            each book. Colleges unlock books via Institutional Tenants → Unlock
            books.
          </p>
        </div>
        <Button
          onClick={() => setIsBookDialogOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl h-14 px-8 font-black shadow-lg transition-all active:scale-95"
        >
          <Plus size={20} className="mr-2" /> New Publication
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {books.map((book) => (
          <Card
            key={book.id}
            className="p-8 border-none shadow-xl rounded-[40px] bg-white group"
          >
            <div className="flex justify-between items-start mb-8">
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
                <Book size={28} />
              </div>
              <Badge className="bg-slate-100 text-emerald-600 border-none font-bold text-[12px] uppercase">
                {book.category}
              </Badge>
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-2">
              {book.title}
            </h3>
            <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-8">
              {book.description || 'No description'}
            </p>
            <div className="pt-8 border-t border-slate-50 flex items-center justify-between">
              <span className="text-xs font-black text-slate-400 uppercase tracking-tighter">
                {book.competencies_count ?? 0} Modules
              </span>
              <button
                type="button"
                onClick={() => openManageContent(book)}
                className="text-blue-600 font-bold text-sm hover:underline"
              >
                Manage Content
              </button>
            </div>
          </Card>
        ))}
        {books.length === 0 && (
          <div className="col-span-full text-center py-16 text-slate-500 font-medium">
            No exam books yet. Publish the first national pack.
          </div>
        )}
      </div>

      {/* New book dialog */}
      <Dialog open={isBookDialogOpen} onOpenChange={setIsBookDialogOpen}>
        <DialogContent className="max-w-lg rounded-[40px] p-0 border-none shadow-2xl overflow-hidden bg-white">
          <div className="p-10">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Sparkles className="text-violet-600" size={24} /> Register New
                Master Book
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateBook} className="mt-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  Official Title
                </label>
                <input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="e.g. National Accounting Exit Mock 2026"
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 ring-emerald-500/30"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  Category (must match department categories)
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.value})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Summarize the scope of this exam book..."
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium min-h-[100px] outline-none"
                />
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  'Publish Book'
                )}
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage competency areas for a book */}
      <Dialog
        open={!!activeBook}
        onOpenChange={(open) => {
          if (!open) setActiveBook(null);
        }}
      >
        <DialogContent className="max-w-2xl rounded-[32px] p-0 border-none shadow-2xl overflow-hidden bg-white max-h-[90vh] overflow-y-auto">
          <div className="p-8 md:p-10">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">
                  Competency Areas
                </p>
                <DialogTitle className="text-2xl font-black text-slate-900">
                  {activeBook?.title}
                </DialogTitle>
                <p className="text-sm text-slate-500 mt-1">
                  Modules students practice under this national book. Category:{' '}
                  <strong>{activeBook?.category}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBook(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleAddModule}
              className="flex flex-col sm:flex-row gap-3 mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-100"
            >
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Module name
                </label>
                <input
                  value={moduleForm.name}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, name: e.target.value })
                  }
                  placeholder="e.g. Financial Accounting"
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 ring-emerald-500/30"
                />
              </div>
              <div className="w-full sm:w-28 space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Minutes
                </label>
                <input
                  type="number"
                  min={5}
                  value={moduleForm.duration_minutes}
                  onChange={(e) =>
                    setModuleForm({
                      ...moduleForm,
                      duration_minutes: Number(e.target.value),
                    })
                  }
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-sm outline-none"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  disabled={moduleSubmitting}
                  className="h-12 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
                >
                  {moduleSubmitting ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <Plus size={18} />
                  )}
                  Add
                </Button>
              </div>
            </form>

            {modulesLoading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="animate-spin text-emerald-600" />
              </div>
            ) : modules.length === 0 ? (
              <div className="py-10 text-center text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl">
                No competency areas yet. Add the first module above.
              </div>
            ) : (
              <ul className="space-y-3">
                {modules.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100 bg-white hover:bg-slate-50/80"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                        <Layers size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-black text-slate-900 truncate">
                          {m.name}
                        </p>
                        <p className="text-xs text-slate-400 font-medium flex items-center gap-2 mt-0.5">
                          <Clock size={12} /> {m.duration_minutes} min
                          <span>·</span>
                          {m.question_count ?? 0} questions
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteModule(m.id)}
                      className="p-2 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
