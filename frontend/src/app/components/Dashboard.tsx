import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../api/client';
import {
  Trophy,
  Target,
  Clock,
  ChevronRight,
  TrendingUp,
  Loader2,
  Upload,
  BookOpen,
  ShieldCheck,
  Star,
  Download,
  FileText,
  Users,
  Ticket,
  Building2,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ClassroomWidget } from './ClassroomWidget';
import { toast } from 'sonner';

interface DashboardData {
  university: string;
  department: string;
  overall: {
    avg_score: number | null;
    total_exams: number;
    ready_score: number;
  };
  metrics: {
    avg_score: number;
    total_exams: number;
    peer_count: number;
    total_questions: number;
    coverage_percent: number;
    study_time_minutes: number;
  };
  by_competency: Array<{
    competency_area__name: string;
    average_score: number;
    national_avg: number;
  }>;
  history: Array<{
    id: number;
    end_time: string;
    score: number;
    competency_area__name: string;
    correct_answers: number;
    total_questions: number;
  }>;
}

function MetricCard({
  label,
  value,
  icon,
  sub,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  sub: string;
}) {
  return (
    <Card className="p-6 border-none shadow-md rounded-3xl bg-white hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            {label}
          </p>
          <p className="text-3xl font-black text-slate-900 mt-2 tracking-tight">
            {value}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-medium">{sub}</p>
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 text-primary">{icon}</div>
      </div>
    </Card>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStaff = isAdmin || isTeacher;

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await apiClient.get('/dashboard/');
        setData(response.data);
      } catch (error) {
        console.error('Dashboard Sync Failed', error);
        toast.error('Could not load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const weakCount = useMemo(
    () =>
      (data?.by_competency || []).filter((c) => (c.average_score || 0) < 50)
        .length,
    [data]
  );

  const handleExportResults = async () => {
    setIsExporting(true);
    try {
      const response = await apiClient.get('/exams/results/export/', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const filename = `${(user?.university_name || 'results').replace(
        /\s+/g,
        '_'
      )}_Results_${new Date().toLocaleDateString()}.csv`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Results CSV downloaded');
    } catch {
      toast.error('Export failed. Admin rights may be required.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadReport = async () => {
    setIsPdfLoading(true);
    try {
      toast.info('Generating readiness report…');
      const response = await apiClient.get('/exams/reports/institutional-pdf/', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Institutional_Readiness_Report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('PDF ready');
    } catch {
      toast.error('Failed to generate PDF report');
    } finally {
      setIsPdfLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center app-canvas">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">
          Loading dashboard…
        </p>
      </div>
    );
  }

  const firstName =
    user?.full_name?.split(' ')[0] || user?.first_name || 'there';

  return (
    <div className="min-h-screen app-canvas pb-24 font-sans">
      {/* Header */}
      <header className="bg-primary text-primary-foreground relative overflow-hidden">
        <div className="container max-w-7xl mx-auto px-6 py-8 md:py-10 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[10px] font-black uppercase tracking-widest mb-4">
              <ShieldCheck size={14} />
              {data?.university || 'Exit Examiner'}
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">
              {isStaff ? 'Institution overview' : 'Your progress'}
              <span className="opacity-90 font-bold"> · {firstName}</span>
            </h1>
            <p className="text-primary-foreground/75 text-sm mt-2 max-w-xl">
              {isStaff
                ? 'Monitor readiness, export results, and jump to admin tools.'
                : data?.department
                  ? `${data.department} · keep practicing toward the national exit exam.`
                  : 'Track coverage, scores, and what to practice next.'}
            </p>
          </motion.div>
        </div>
        <div
          className="absolute -top-20 -right-20 w-72 h-72 rounded-full blur-3xl opacity-30"
          style={{ background: 'var(--brand-glow)' }}
        />
      </header>

      <div className="container max-w-7xl mx-auto px-6 -mt-4 space-y-8 relative z-20">
        {/* Admin-only actions */}
        {isAdmin && (
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={handleExportResults}
              disabled={isExporting}
              className="rounded-xl border-slate-200 bg-white font-bold text-xs uppercase tracking-wider gap-2 shadow-sm"
            >
              {isExporting ? (
                <Loader2 className="animate-spin size-4" />
              ) : (
                <Download size={16} />
              )}
              Export CSV
            </Button>
            <Button
              onClick={handleDownloadReport}
              disabled={isPdfLoading}
              className="bg-primary text-primary-foreground gap-2 rounded-xl h-10 px-5 font-bold shadow-md"
            >
              {isPdfLoading ? (
                <Loader2 className="animate-spin size-4" />
              ) : (
                <FileText size={16} />
              )}
              Readiness PDF
            </Button>
          </div>
        )}

        {/* KPI row — labels adapt by role */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label={isStaff ? 'Institution mock avg' : 'Mock readiness'}
            value={`${data?.overall?.ready_score ?? 0}%`}
            icon={<Star size={20} />}
            sub="Full exit mock average"
          />
          <MetricCard
            label={isStaff ? 'Topic performance' : 'Topic average'}
            value={`${data?.overall?.avg_score ?? 0}%`}
            icon={<Target size={20} />}
            sub="Subject-based exams"
          />
          <MetricCard
            label={isStaff ? 'Active students' : 'Bank coverage'}
            value={
              isStaff
                ? `${data?.metrics?.peer_count ?? 0}`
                : `${data?.metrics?.coverage_percent ?? 0}%`
            }
            icon={isStaff ? <Users size={20} /> : <BookOpen size={20} />}
            sub={
              isStaff
                ? 'Peers in scope'
                : `${data?.metrics?.total_questions ?? 0} questions in bank`
            }
          />
          <MetricCard
            label={isStaff ? 'Sessions completed' : 'Study time'}
            value={
              isStaff
                ? `${data?.overall?.total_exams ?? 0}`
                : `${data?.metrics?.study_time_minutes ?? 0}m`
            }
            icon={isStaff ? <Activity size={20} /> : <Clock size={20} />}
            sub={isStaff ? 'Completed attempts' : 'Total practice time'}
          />
        </div>

        {/* Student readiness checklist — once, not duplicated elsewhere */}
        {!isStaff && (
          <Card className="p-6 md:p-8 border-none shadow-md rounded-3xl bg-white">
            <div className="flex items-center justify-between mb-5 gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Exit exam readiness
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Clear targets — focus on incomplete items
                </p>
              </div>
              <Badge className="bg-primary/10 text-primary border-none font-bold text-[10px] uppercase">
                Plan
              </Badge>
            </div>
            <ul className="space-y-3">
              {[
                {
                  done: (data?.metrics?.coverage_percent || 0) >= 40,
                  label: 'Cover at least 40% of the question bank',
                  detail: `${data?.metrics?.coverage_percent ?? 0}% covered`,
                  action: () => navigate('/exams'),
                  actionLabel: 'Practice',
                },
                {
                  done: (data?.overall?.avg_score || 0) >= 60,
                  label: 'Reach 60%+ on topic exams',
                  detail: `Topic avg: ${data?.overall?.avg_score ?? 0}%`,
                  action: () => navigate('/exams'),
                  actionLabel: 'Take exam',
                },
                {
                  done: (data?.overall?.ready_score || 0) >= 65,
                  label: 'Score 65%+ on a full exit mock',
                  detail: `Mock: ${data?.overall?.ready_score ?? 0}%`,
                  action: () => navigate('/exams'),
                  actionLabel: 'Full mock',
                },
                {
                  done:
                    weakCount === 0 && (data?.by_competency?.length || 0) > 0,
                  label: 'No critical weak subjects (all ≥ 50%)',
                  detail: `${weakCount} weak area(s)`,
                  action: () => navigate('/analytics'),
                  actionLabel: 'Analytics',
                },
              ].map((item, i) => (
                <li
                  key={i}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl border ${
                    item.done
                      ? 'bg-emerald-50/70 border-emerald-100'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                        item.done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {item.done ? '✓' : i + 1}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`font-bold text-sm ${
                          item.done ? 'text-emerald-800' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  {!item.done && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={item.action}
                      className="rounded-xl font-bold text-xs shrink-0"
                    >
                      {item.actionLabel}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Admin quick links — replaces scattered upload-only cards */}
        {isAdmin && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              {
                label: 'Import questions',
                path: '/admin/upload',
                icon: Upload,
              },
              { label: 'Vouchers', path: '/admin/vouchers', icon: Ticket },
              {
                label: 'Departments',
                path: '/admin/departments',
                icon: Building2,
              },
              {
                label: 'Classrooms',
                path: '/admin/classrooms',
                icon: Users,
              },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-primary/20 transition-all text-left"
              >
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <item.icon size={18} />
                </div>
                <span className="font-bold text-sm text-slate-800">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            {!isStaff && (
              <Card className="p-6 border-none shadow-md rounded-3xl bg-white">
                <ClassroomWidget />
              </Card>
            )}

            <Card className="rounded-3xl border-none shadow-md bg-white overflow-hidden">
              <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                <h3 className="text-lg font-black text-slate-900">
                  Recent sessions
                </h3>
                <Badge className="bg-slate-100 text-slate-600 border-none font-bold text-[10px]">
                  History
                </Badge>
              </div>
              <div className="divide-y divide-slate-50">
                {(data?.history || []).map((exam) => (
                  <motion.div
                    key={exam.id}
                    whileHover={{ x: 4 }}
                    className="p-5 flex items-center justify-between hover:bg-slate-50/80 transition-all cursor-pointer group"
                    onClick={() => navigate(`/exam-review/${exam.id}`)}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`p-3 rounded-2xl shrink-0 ${
                          exam.score >= 50
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <Trophy size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate group-hover:text-primary">
                          {exam.competency_area__name || 'Full mock'}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                          {exam.end_time
                            ? new Date(exam.end_time).toLocaleDateString(
                                undefined,
                                { month: 'short', day: 'numeric' }
                              )
                            : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-lg font-black text-slate-900">
                          {exam.correct_answers}
                          <span className="text-slate-300 font-light">/</span>
                          <span className="text-sm text-slate-400">
                            {exam.total_questions}
                          </span>
                        </p>
                        <p
                          className={`text-[10px] font-black uppercase ${
                            exam.score >= 50
                              ? 'text-emerald-600'
                              : 'text-rose-500'
                          }`}
                        >
                          {Number(exam.score).toFixed(0)}%
                        </p>
                      </div>
                      <ChevronRight
                        className="text-slate-200 group-hover:text-primary"
                        size={20}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
              {(data?.history?.length || 0) === 0 && (
                <div className="p-14 text-center text-slate-400 text-sm">
                  No sessions yet.{' '}
                  {!isStaff && (
                    <button
                      type="button"
                      className="text-primary font-bold hover:underline"
                      onClick={() => navigate('/exams')}
                    >
                      Start practicing
                    </button>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Side column — benchmarks once */}
          <div className="space-y-6">
            <Card className="p-6 border-none shadow-md rounded-3xl bg-white">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">
                {isStaff ? 'Curriculum benchmarks' : 'Your subjects'}
              </h2>
              <div className="space-y-6">
                {(data?.by_competency || []).length === 0 && (
                  <p className="text-sm text-slate-400">
                    No competency data yet.
                  </p>
                )}
                {(data?.by_competency || []).map((comp) => (
                  <div key={comp.competency_area__name}>
                    <div className="flex justify-between items-end mb-2 gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-700 uppercase tracking-wide truncate">
                          {comp.competency_area__name}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                          National avg {comp.national_avg}%
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg font-black text-xs shrink-0 ${
                          comp.average_score >= comp.national_avg
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {Number(comp.average_score).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.min(100, comp.average_score)}%`,
                        }}
                        transition={{ duration: 1, ease: 'circOut' }}
                        className={`h-full rounded-full ${
                          comp.average_score >= 75
                            ? 'bg-emerald-500'
                            : 'bg-primary'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <button
              type="button"
              onClick={() => navigate(isStaff ? '/admin/dashboard' : '/analytics')}
              className="w-full p-5 rounded-3xl bg-primary text-primary-foreground text-left shadow-lg hover:opacity-95 transition-opacity"
              style={{ boxShadow: '0 12px 28px var(--brand-glow)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-80">
                    Next
                  </p>
                  <p className="font-black mt-1">
                    {isStaff ? 'Admin analytics' : 'Detailed analytics'}
                  </p>
                </div>
                <ArrowRight size={20} />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
