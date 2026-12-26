/// <reference types="vite/client" />

import { useState, useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AnimatePresence } from 'motion/react';

// Contexts
import { AuthProvider } from './contexts/AuthContext';
import { AdminModeProvider } from './contexts/AdminContext';
import { ProtectedRoute } from './components/ProtectedRoute';

// Layouts
import { MobileLayout } from './components/MobileLayout'; // This is your Sidebar Layout

// Pages - Root Domain (Marketing & SaaS Owner)
import { MarketingLandingPage } from './pages/MarketingLandingPage';
import { InstitutionSignup } from './pages/InstitutionSignup';
import { OwnerDashboard } from './pages/admin/OwnerDashboard';

// Pages - Tenant Domain (University Portal)
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './components/Dashboard';
import MainAdminDashboard from './pages/admin/MainAdminDashboard';
import { ExamList } from './components/ExamList';
import { ExamSession } from './components/ExamSession';
import { Analytics } from './components/Analytics';
import { Profile } from './components/Profile';
import { AdminVouchers } from './pages/AdminVouchers';
import { AdminQuestionUpload } from './pages/AdminQuestionUpload';
import Departments from './pages/admin/Departments';
import { OwnerTenantManager } from './pages/admin/OwnerTenantManager';
import { TeacherClassrooms } from './pages/TeacherClassrooms';
import {MasterLibrary } from './pages/admin/MasterLibrary';
import {TenantNotFound} from './pages/TenantNotFound'

//APIs
import apiClient from './api/client';

// UI Components
import { SplashScreen } from './components/SplashScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Toaster } from './components/ui/sonner';

// Style 
import '../styles/theme.css'; 
import '../styles/app.css';


export default function App() {

  
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const [config, setConfig] = useState<any>(null);
  const [isTenantValid, setIsTenantValid] = useState<boolean | null>(null);
  const [tenantSlug, setTenantSlug] = useState<string>('');
  const EC2_DOMAIN = "ec2-51-20-150-131.eu-north-1.compute.amazonaws.com";
  const PRODUCTION_ROOT = "ethioexitexamprep.xyz";

  // Robust root-domain detection: marketing site + owner portal live here.
  // Covers localhost, EC2, production apex and www.
  const isRootDomain = useMemo(() => {
    const hostname = window.location.hostname.toLowerCase();

    const ROOT_HOSTS = new Set([
      "localhost",
      "127.0.0.1",
      EC2_DOMAIN,
      PRODUCTION_ROOT,
      `www.${PRODUCTION_ROOT}`,
    ]);

    if (ROOT_HOSTS.has(hostname)) {
      console.log("Root domain detected:", hostname);
      return true;
    }

    // Also treat pure IP or single-label hosts as root
    if (!hostname.includes(".")) {
      return true;
    }

    console.log("Tenant / subdomain host:", hostname);
    return false;
  }, []);

  console.log("APP STARTED");
  console.log("Host:", window.location.hostname);
  console.log("Path:", window.location.pathname);
  console.log("isRootDomain:", isRootDomain);
 

  useEffect(() => {
    const setVH = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };

    setVH();

    window.addEventListener('resize', setVH);

    const timer = setTimeout(
      () => setIsSplashLoading(false),
      1500
    );

    return () => {
      window.removeEventListener('resize', setVH);
      clearTimeout(timer);
    };
  }, []);
  

  function getBrightness(hex: string): number {
    let cleanHex = hex.replace('#', '');

    if (cleanHex.length === 3) {
      cleanHex = cleanHex
        .split('')
        .map(char => char + char)
        .join('');
    }

    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    return (r * 299 + g * 587 + b * 114) / 1000;
  }

  function hexToRgbString(hex: string): string {
    let cleanHex = hex.replace('#', '');

    if (cleanHex.length === 3) {
      cleanHex = cleanHex
        .split('')
        .map(char => char + char)
        .join('');
    }

    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    return `${r} ${g} ${b}`;
  }

  const applyBrandColor = (hex: string) => {
    if (!hex) {
      console.error(
        'Branding Error: No hex code received from API'
      );
      return;
    }

    const root = document.documentElement;
    const rgbValues = hexToRgbString(hex);
    const [r, g, b] = rgbValues.split(' ').map(Number);
    const brightness = getBrightness(hex);
    const fgColor = brightness > 155 ? '#0f172a' : '#ffffff';

    // Core brand (drives bg-primary / text-primary via theme)
    root.style.setProperty('--brand-neural-rgb', rgbValues);
    root.style.setProperty('--brand-neural-fg', fgColor);

    // Soft surfaces for eye comfort — tinted page & card washes
    root.style.setProperty(
      '--brand-soft',
      `rgba(${r}, ${g}, ${b}, 0.08)`
    );
    root.style.setProperty(
      '--brand-soft-strong',
      `rgba(${r}, ${g}, ${b}, 0.14)`
    );
    root.style.setProperty(
      '--brand-glow',
      `rgba(${r}, ${g}, ${b}, 0.22)`
    );
    root.style.setProperty('--brand-hex', hex.startsWith('#') ? hex : `#${hex}`);

    // Comfortable page background: warm off-white mixed with a hint of brand
    root.style.setProperty(
      '--app-canvas',
      `color-mix(in srgb, rgb(${r} ${g} ${b}) 6%, #f8fafc)`
    );

    console.log(`Brand applied: ${hex} → RGB(${rgbValues}), fg ${fgColor}`);
  };


  useEffect(() => {
    const host = window.location.hostname;

    console.log('Current Host:', host);
    console.log('Is Root Domain?', isRootDomain);

    // Root domains do not have a university tenant
    if (isRootDomain) {
      console.log(
        'Root domain detected. Skipping tenant configuration.'
      );
      setIsTenantValid(null); // not applicable
      return;
    }

    console.log('Fetching University Config...');

    apiClient
      .get('/core/tenant-config/')
      .then(res => {
        console.log(
          'API Response Data:',
          res.data
        );
        setTenantSlug(res.data.slug);
        setIsTenantValid(true);

        const universityColor =
          res.data.primary_color;

        applyBrandColor(universityColor);
      })
      .catch(err => {
        console.log('Tenant config failed:', err?.response?.status || err);
        setIsTenantValid(false);
        // Derive a best-effort slug from the hostname for the not-found page
        const parts = host.split('.');
        if (parts.length >= 2) {
          setTenantSlug(parts[0]);
        }
      });
  }, [isRootDomain]);
  
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminModeProvider>
          <div className="min-h-screen bg-background font-sans">
            <Toaster />
            <OfflineIndicator />
            <AnimatePresence mode="wait">
              {isSplashLoading ? (
                <SplashScreen key="splash" />
              ) :(
                <Routes>
                  {/* --- COMMON ROUTES (Available Everywhere) --- */}
                  <Route path="/login" element={<Login />} />

                  {isRootDomain ? (
                    /* --- CASE 1: ROOT DOMAIN (SaaS Sales & Master Admin) --- */
                    <>
                      <Route path="/" element={<MarketingLandingPage />} />
                      <Route path="/signup-institution" element={<InstitutionSignup />} />
                      
                      {/* Master Owner Routes (Wrapped in Sidebar Layout) */}
                      <Route element={<ProtectedRoute><MobileLayout /></ProtectedRoute>}>
                        <Route path="/admin/upload" element={<AdminQuestionUpload />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/owner/universities" element={<OwnerTenantManager />} />
                        <Route path="/owner" element={<OwnerDashboard />} />
                        <Route path="/owner/library" element={<MasterLibrary />} />
                      </Route>
                      
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </>
                  ) : isTenantValid === false ? (
                    /* --- Invalid / unknown university subdomain --- */
                    <>
                      <Route path="*" element={<TenantNotFound requestedSlug={tenantSlug} />} />
                    </>
                  ) : isTenantValid === null && !isRootDomain ? (
                    /* --- Still resolving tenant config --- */
                    <>
                      <Route path="*" element={
                        <div className="h-screen w-screen flex items-center justify-center bg-primary text-white font-bold">
                          Loading portal…
                        </div>
                      } />
                    </>
                  ) : (
                    /* --- CASE 2: SUBDOMAIN (University Portals) --- */
                    <>
                      <Route path="/register" element={<Register />} />

                      {/* Main Portal Shell (Sidebar + Content) */}
                      <Route element={<ProtectedRoute><MobileLayout /></ProtectedRoute>}>
                        <Route index element={<Dashboard />} />
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="/admin/classrooms" element={<TeacherClassrooms />} />
                        <Route path="exams" element={<ExamList />} />
                        <Route path="analytics" element={<Analytics />} />
                        <Route path="profile" element={<Profile />} />
                        
                        {/* Dean/Teacher Specific Routes */}
                        <Route path="admin/dashboard" element={<MainAdminDashboard />} />
                        <Route path="admin/vouchers" element={<AdminVouchers />} />
                        <Route path="admin/departments" element={<Departments />} />
                        <Route path="admin/upload" element={<AdminQuestionUpload />} />
                      </Route>

                      {/* Full-Screen Exam Mode (No Sidebar) */}
                      <Route path="/exam/:examId" element={<ProtectedRoute><ExamSession /></ProtectedRoute>} />
                      
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </>
                  )}
                </Routes>
              )}
            </AnimatePresence>
          </div>
        </AdminModeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

 