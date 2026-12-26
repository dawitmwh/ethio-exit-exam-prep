import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';  
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { GraduationCap, AlertCircle, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tenantName, setTenantName] = useState('University');
  
  const { user, login } = useAuth();
  const navigate = useNavigate();

  // Detect which university portal this is (only on real tenant subdomains)
  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    const ROOT_HOSTS = new Set([
      'localhost',
      '127.0.0.1',
      'ec2-51-20-150-131.eu-north-1.compute.amazonaws.com',
      'ethioexitexamprep.xyz',
      'www.ethioexitexamprep.xyz',
    ]);

    if (ROOT_HOSTS.has(host) || !host.includes('.')) {
      // Root / marketing domain → generic branding
      setTenantName('Exit Examiner');
      return;
    }

    // Subdomain (e.g. aau.ethioexitexamprep.xyz or aau.localhost)
    const slug = host.split('.')[0];
    if (slug && !['www', 'api', 'admin'].includes(slug)) {
      setTenantName(slug.charAt(0).toUpperCase() + slug.slice(1));
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      // 1. Perform Login
      await login(email, password);
      
      // 2. DETECT DESTINATION
      const host = window.location.hostname.toLowerCase();
      const ROOT_HOSTS = new Set([
        'localhost',
        '127.0.0.1',
        'ec2-51-20-150-131.eu-north-1.compute.amazonaws.com',
        'ethioexitexamprep.xyz',
        'www.ethioexitexamprep.xyz',
      ]);
      const isRoot = ROOT_HOSTS.has(host);

      if (isRoot) {
        // Root domain → SaaS owner / master portal
        toast.success("Master Portal Access Granted");
        navigate('/owner', { replace: true });
      } else {
        // Tenant subdomain → Student / Dean dashboard
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setError("Invalid Credentials");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4 app-canvas">
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-60 blur-3xl"
        style={{ background: 'var(--brand-soft-strong)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-16 -right-16 h-80 w-80 rounded-full opacity-50 blur-3xl"
        style={{ background: 'var(--brand-glow)' }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-[440px] relative z-10"
      >
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-[20px] mb-5 bg-primary text-primary-foreground shadow-lg"
            style={{ boxShadow: '0 16px 40px var(--brand-glow)' }}
          >
            <GraduationCap className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">
            {tenantName} Portal
          </h1>
          <p className="text-slate-500 font-medium text-sm">
            National Exit Exam Preparation
          </p>
        </div>

        <Card className="p-8 md:p-10 border border-slate-200/80 bg-white/90 backdrop-blur-xl shadow-xl rounded-[28px]">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-500 font-bold text-xs uppercase tracking-widest ml-1">
                University / College Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@university.edu.et"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-14 bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:ring-primary rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center ml-1">
                <Label htmlFor="password" className="text-slate-500 font-bold text-xs uppercase tracking-widest">
                  Password
                </Label>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-14 bg-slate-50 border-slate-200 text-slate-900 focus-visible:ring-primary rounded-2xl"
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 text-sm text-rose-600 bg-rose-50 p-4 rounded-2xl border border-rose-100"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="font-medium">{error}</span>
              </motion.div>
            )}

            <Button
              type="submit"
              className="w-full h-14 bg-primary hover:opacity-95 text-primary-foreground rounded-2xl font-black text-base shadow-lg transition-all active:scale-[0.98]"
              style={{ boxShadow: '0 12px 28px var(--brand-glow)' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Authenticating
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign in <ArrowRight size={18} />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500 font-medium">
              New student?{' '}
              <Link
                to="/register"
                className="text-primary font-bold hover:underline transition-colors ml-1"
              >
                Sign up here
              </Link>
            </p>
          </div>
        </Card>

        {/* Trust Footer */}
        <div className="mt-10 flex items-center justify-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all duration-700">
           <div className="flex items-center gap-2 text-white">
              <ShieldCheck size={16} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">Secure Session</span>
           </div>
           <div className="w-1 h-1 bg-slate-700 rounded-full" />
           <div className="text-white text-[10px] font-black uppercase tracking-[0.2em]">MoE Standards</div>
        </div>
      </motion.div>
    </div>
  );
}

 
