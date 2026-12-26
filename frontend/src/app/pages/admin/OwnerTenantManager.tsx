import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import {
  Building2,
  Users,
  Power,
  ExternalLink,
  Search,
  Loader2,
  Plus,
  BookOpen,
  Unlock,
  Lock,
  X,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Badge } from '../../components/ui/badge';

interface Tenant {
  id: number;
  name: string;
  slug: string;
  voucher_balance: number;
  student_count: number;
  is_active: boolean;
}

interface BookRow {
  id: number;
  title: string;
  category: string;
  competencies_count?: number;
}

interface SubscriptionRow {
  id: number;
  book_id: number;
  book_title: string;
  book_category: string;
  unlocked_at?: string;
}

export function OwnerTenantManager() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Unlock books dialog
  const [activeUni, setActiveUni] = useState<Tenant | null>(null);
  const [allBooks, setAllBooks] = useState<BookRow[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [subLoading, setSubLoading] = useState(false);
  const [busyBookId, setBusyBookId] = useState<number | null>(null);

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    try {
      const res = await apiClient.get('/owner/institutions/');
      const raw = res.data;
      setTenants(Array.isArray(raw) ? raw : raw?.results || []);
    } catch {
      toast.error('Failed to fetch institutional directory');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id: number) => {
    try {
      await apiClient.post(`/owner/institutions/${id}/toggle-status/`);
      toast.success('Institutional status updated');
      fetchTenants();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleAddCredits = async (id: number) => {
    const amount = window.prompt('Enter credit amount to add:');
    if (!amount) return;
    try {
      await apiClient.post(`/owner/institutions/${id}/add_credits/`, {
        amount,
      });
      toast.success('Credits injected successfully');
      fetchTenants();
    } catch {
      toast.error('Credit injection failed');
    }
  };

  const openUnlockDialog = async (uni: Tenant) => {
    setActiveUni(uni);
    setSubLoading(true);
    try {
      const [booksRes, subsRes] = await Promise.all([
        apiClient.get('/owner/books/'),
        apiClient.get(`/owner/institutions/${uni.id}/subscriptions/`),
      ]);
      const booksRaw = booksRes.data;
      const subsRaw = subsRes.data;
      setAllBooks(Array.isArray(booksRaw) ? booksRaw : booksRaw?.results || []);
      setSubscriptions(
        Array.isArray(subsRaw) ? subsRaw : subsRaw?.results || []
      );
    } catch {
      toast.error('Failed to load books / subscriptions');
      setAllBooks([]);
      setSubscriptions([]);
    } finally {
      setSubLoading(false);
    }
  };

  const subscribedIds = new Set(subscriptions.map((s) => s.book_id));

  const handleSubscribe = async (bookId: number) => {
    if (!activeUni) return;
    setBusyBookId(bookId);
    try {
      const res = await apiClient.post(
        `/owner/institutions/${activeUni.id}/subscribe/`,
        { book_id: bookId }
      );
      const sub = res.data.subscription;
      if (sub) {
        setSubscriptions((prev) => {
          if (prev.some((p) => p.book_id === sub.book_id)) return prev;
          return [...prev, sub];
        });
      }
      toast.success(res.data.message || 'Book unlocked');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Subscribe failed');
    } finally {
      setBusyBookId(null);
    }
  };

  const handleUnsubscribe = async (bookId: number) => {
    if (!activeUni) return;
    if (!confirm('Revoke this book for the university? Students will lose access to its modules.')) {
      return;
    }
    setBusyBookId(bookId);
    try {
      await apiClient.post(`/owner/institutions/${activeUni.id}/unsubscribe/`, {
        book_id: bookId,
      });
      setSubscriptions((prev) => prev.filter((s) => s.book_id !== bookId));
      toast.success('Book access revoked');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Unsubscribe failed');
    } finally {
      setBusyBookId(null);
    }
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen app-canvas p-6 md:p-12 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em] mb-2">
            Registry Division
          </p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">
            Institutional <span className="text-emerald-600">Tenants.</span>
          </h1>
          <p className="text-slate-500 font-medium mt-2">
            Oversee university workspaces, licenses, and book unlocks.
          </p>
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            placeholder="Search university..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 ring-violet-500/20 font-bold text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <section className="bg-white rounded-[40px] border border-slate-200 shadow-xl shadow-indigo-900/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                <th className="p-8">University & Portal</th>
                <th className="p-8">Seat Balance</th>
                <th className="p-8">Usage</th>
                <th className="p-8">Status</th>
                <th className="p-8 text-right">Operation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredTenants.map((uni) => (
                <tr
                  key={uni.id}
                  className="hover:bg-slate-50/50 transition-all group"
                >
                  <td className="p-8">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-emerald-600 font-black">
                        {uni.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-slate-900 leading-none mb-1">
                          {uni.name}
                        </p>
                        <a
                          href={`http://${uni.slug}.localhost:5173`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-blue-500 flex items-center gap-1 hover:underline"
                        >
                          {uni.slug}.localhost <ExternalLink size={14} />
                        </a>
                      </div>
                    </div>
                  </td>

                  <td className="p-8">
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-black text-slate-900">
                        {uni.voucher_balance}
                      </span>
                      <button
                        onClick={() => handleAddCredits(uni.id)}
                        className="p-1.5 bg-emerald-500 rounded-lg text-white hover:bg-emerald-600 transition-all"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </td>

                  <td className="p-8">
                    <div className="flex items-center gap-2 text-slate-600 font-bold text-sm">
                      <Users size={20} className="text-emerald-500" />
                      {uni.student_count} Students
                    </div>
                  </td>

                  <td className="p-8">
                    <span
                      className={`px-4 py-1.5 rounded-xl text-[10px] font-black tracking-widest ${
                        uni.is_active
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          : 'bg-rose-50 text-rose-600 border border-rose-100'
                      }`}
                    >
                      {uni.is_active ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>

                  <td className="p-8">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openUnlockDialog(uni)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-xs hover:bg-indigo-600 hover:text-white transition-all"
                        title="Unlock exam books"
                      >
                        <BookOpen size={16} />
                        Unlock books
                      </button>
                      <button
                        onClick={() => toggleStatus(uni.id)}
                        className={`p-3 rounded-2xl transition-all ${
                          uni.is_active
                            ? 'bg-rose-50 text-rose-400 hover:bg-rose-500 hover:text-white'
                            : 'bg-emerald-50 text-emerald-400 hover:bg-emerald-500 hover:text-white'
                        }`}
                        title={
                          uni.is_active
                            ? 'Suspend University'
                            : 'Activate University'
                        }
                      >
                        <Power size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTenants.length === 0 && (
            <div className="p-20 text-center text-slate-400 font-medium italic">
              No matching institutions found.
            </div>
          )}
        </div>
      </section>

      {/* Unlock books dialog */}
      <Dialog
        open={!!activeUni}
        onOpenChange={(open) => {
          if (!open) setActiveUni(null);
        }}
      >
        <DialogContent className="max-w-2xl rounded-[32px] p-0 border-none shadow-2xl overflow-hidden bg-white max-h-[90vh] overflow-y-auto">
          <div className="p-8 md:p-10">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">
                  Book licenses
                </p>
                <DialogTitle className="text-2xl font-black text-slate-900">
                  {activeUni?.name}
                </DialogTitle>
                <p className="text-sm text-slate-500 mt-1">
                  Unlock master Exam Books so this college sees competency areas
                  and can run mocks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveUni(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            {subLoading ? (
              <div className="py-16 flex justify-center">
                <Loader2 className="animate-spin text-indigo-600" size={32} />
              </div>
            ) : allBooks.length === 0 ? (
              <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl mt-6">
                No Exam Books in the Master Library yet. Create one under{' '}
                <strong>Owner → Library</strong> first.
              </div>
            ) : (
              <ul className="mt-6 space-y-3">
                {allBooks.map((book) => {
                  const unlocked = subscribedIds.has(book.id);
                  const busy = busyBookId === book.id;
                  return (
                    <li
                      key={book.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border ${
                        unlocked
                          ? 'bg-emerald-50/50 border-emerald-100'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-black text-slate-900">
                            {book.title}
                          </p>
                          <Badge className="bg-white border border-slate-200 text-slate-600 font-bold text-[10px] uppercase">
                            {book.category}
                          </Badge>
                          {unlocked && (
                            <Badge className="bg-emerald-100 text-emerald-700 border-none font-bold text-[10px] uppercase gap-1">
                              <Check size={12} /> Unlocked
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 font-medium">
                          {book.competencies_count ?? 0} competency modules
                        </p>
                      </div>
                      {unlocked ? (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleUnsubscribe(book.id)}
                          className="rounded-xl font-bold text-xs gap-2 shrink-0 border-rose-200 text-rose-600 hover:bg-rose-50"
                        >
                          {busy ? (
                            <Loader2 className="animate-spin" size={14} />
                          ) : (
                            <Lock size={14} />
                          )}
                          Revoke
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSubscribe(book.id)}
                          className="rounded-xl font-bold text-xs gap-2 shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                          {busy ? (
                            <Loader2 className="animate-spin" size={14} />
                          ) : (
                            <Unlock size={14} />
                          )}
                          Unlock
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
