import { useState, useEffect, useMemo } from 'react';
import apiClient from '../api/client';
import { 
  Upload, 
  FileText, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  HelpCircle,
  BookOpen
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

interface Competency {
  id: number;
  name: string;
  book_title?: string;
  duration_minutes?: number;
  question_count?: number;
}

function isRootHost(): boolean {
  const host = window.location.hostname.toLowerCase();
  const roots = new Set([
    'localhost',
    '127.0.0.1',
    'ec2-51-20-150-131.eu-north-1.compute.amazonaws.com',
    'ethioexitexamprep.xyz',
    'www.ethioexitexamprep.xyz',
  ]);
  return roots.has(host) || !host.includes('.');
}

export function AdminQuestionUpload() {
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const onRoot = useMemo(() => isRootHost(), []);

  // Fetch competency areas — owner master list on root, tenant subscribed list on subdomain
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    const endpoint = onRoot
      ? '/owner/master-competencies/'
      : '/competency-areas/';

    apiClient
      .get(endpoint)
      .then((res) => {
        if (cancelled) return;
        // DRF may return a bare array or a paginated { results: [] }
        const raw = res.data;
        const list: Competency[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : [];
        setCompetencies(list);
        if (list.length === 0) {
          setLoadError(
            onRoot
              ? 'No competency areas in the master library yet. Create an Exam Book and add competency areas (Django admin or Owner → Library), then refresh.'
              : 'No competency areas available for this university. An owner must create an Exam Book, add competency areas, and attach a University Book Subscription for your institution. Then refresh this page.'
          );
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Competency load failed', err);
        const status = err?.response?.status;
        setLoadError(
          status === 403
            ? 'You do not have permission to load competency areas. Sign in as a university admin or platform owner.'
            : 'Failed to load competency areas. Check your connection and try again.'
        );
        toast.error('Failed to load competency areas');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [onRoot]);

  const downloadTemplate = () => {
    const headers =
      'text,option_a,option_b,option_c,option_d,correct_option,explanation\n';
    const sample =
      '"Which organ filters blood?","Liver","Heart","Kidneys","Lungs","C","The kidneys filter blood to form urine."\n';
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'exam_template.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !selectedCompId) {
      return toast.error('Please select a competency area and a CSV file.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('competency_area_id', selectedCompId);

    setIsUploading(true);
    try {
      const response = await apiClient.post(
        '/exams/questions/upload-csv/',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      toast.success(response.data.message || 'Import complete');
      setFile(null);
      setSelectedCompId('');
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error || 'Import failed. Check CSV format.';
      toast.error(errorMsg);
    } finally {
      setIsUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center md:ml-64">
        <Loader2 className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen app-canvas p-6 md:p-12 space-y-10">
      <header className="max-w-4xl mx-auto mb-6">
        <h1 className="text-3xl font-black text-slate-900">Content Factory</h1>
        <p className="text-slate-500">
          Bulk upload questions to your question bank via CSV.
          {onRoot ? ' (Platform master library)' : ' (This university)'}
        </p>
      </header>

      <main className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT: INSTRUCTIONS */}
        <section className="lg:col-span-1 space-y-6">
          <Card className="p-6 bg-emerald-900 text-white border-none shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="text-indigo-300" size={20} />
              <h2 className="font-bold">Instructions</h2>
            </div>
            <ul className="text-sm space-y-4 opacity-80 list-disc ml-4">
              <li>Use UTF-8 encoded CSV files.</li>
              <li>The &quot;correct_option&quot; must be A, B, C, or D.</li>
              <li>Do not change the header names in the template.</li>
              <li>Each question must have exactly 4 options.</li>
              <li>
                Competency areas appear after an Exam Book exists and (for
                colleges) a University Book Subscription is linked.
              </li>
            </ul>
            <Button
              onClick={downloadTemplate}
              variant="outline"
              className="w-full mt-8 bg-white/10 border-white/20 hover:bg-white/20 text-white gap-2"
            >
              <Download size={18} /> Download Template
            </Button>
          </Card>
        </section>

        {/* RIGHT: UPLOAD FORM */}
        <section className="lg:col-span-2">
          <Card className="p-8 border-none shadow-sm bg-white">
            {loadError && (
              <div className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <AlertCircle className="shrink-0 mt-0.5" size={20} />
                <div className="text-sm space-y-1">
                  <p className="font-bold">Target Competency Area unavailable</p>
                  <p className="opacity-90">{loadError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-8">
              {/* SUBJECT SELECT */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <BookOpen size={16} className="text-emerald-600" />
                  Target Competency Area
                </label>
                <select
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 ring-indigo-500 transition-all disabled:opacity-60"
                  value={selectedCompId}
                  onChange={(e) => setSelectedCompId(e.target.value)}
                  required
                  disabled={competencies.length === 0}
                >
                  <option value="">
                    {competencies.length === 0
                      ? 'No competency areas available…'
                      : 'Choose a subject…'}
                  </option>
                  {competencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.book_title ? `${c.book_title} — ` : ''}
                      {c.name}
                      {typeof c.question_count === 'number'
                        ? ` (${c.question_count} Qs)`
                        : ''}
                    </option>
                  ))}
                </select>
                {competencies.length > 0 && (
                  <p className="text-xs text-slate-400">
                    {competencies.length} area
                    {competencies.length === 1 ? '' : 's'} available
                  </p>
                )}
              </div>

              {/* FILE DROPZONE */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">
                  CSV File
                </label>
                <div
                  className={`relative group border-2 border-dashed rounded-[32px] transition-all p-12 text-center ${
                    file
                      ? 'border-green-500 bg-green-50/30'
                      : 'border-slate-200 hover:border-emerald-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    type="file"
                    accept=".csv"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    disabled={competencies.length === 0}
                  />
                  <div className="flex flex-col items-center">
                    {file ? (
                      <>
                        <CheckCircle2
                          className="text-green-500 mb-4"
                          size={48}
                        />
                        <p className="font-bold text-slate-900">{file.name}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="p-4 bg-white rounded-2xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                          <Upload className="text-emerald-600" size={32} />
                        </div>
                        <p className="font-bold text-slate-900">
                          Click or drag CSV here
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Limit 2MB per upload
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isUploading || competencies.length === 0}
                className="w-full h-16 rounded-[20px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
              >
                {isUploading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="animate-spin" /> Analyzing &amp;
                    Importing...
                  </span>
                ) : (
                  'Initiate Bulk Import'
                )}
              </Button>
            </form>
          </Card>
        </section>
      </main>
    </div>
  );
}
