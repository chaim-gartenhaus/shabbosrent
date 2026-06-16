import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import { RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

const AuthDebug = () => {
  const { user, session, loading } = useAuth();
  const [envInfo, setEnvInfo] = useState({});
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    // 1. Collect Env Info directly from import.meta.env
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    
    const env = {
      VITE_SUPABASE_URL: url || 'Missing',
      VITE_SUPABASE_ANON_KEY: key 
        ? `${key.substring(0, 15)}...${key.substring(key.length - 5)}` // Show partial key for verification
        : 'Missing',
      Origin: window.location.origin,
      UserAgent: navigator.userAgent,
      Mode: import.meta.env.MODE, // 'production' or 'development'
    };
    setEnvInfo(env);
  }, []);

  const runConnectionTest = async () => {
    setTestResult('Testing connection...');
    try {
      const start = performance.now();
      // Simple query to public table to test connection
      const { data, error, count } = await supabase
        .from('cities')
        .select('*', { count: 'exact', head: true });
      
      const end = performance.now();
      
      if (error) throw error;
      
      setTestResult(`Success! Ping took ${(end - start).toFixed(2)}ms. Table accessible.`);
    } catch (err) {
      console.error("Connection test failed:", err);
      setTestResult(`Error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-mono text-sm" dir="ltr">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold mb-6 text-slate-800">Auth & Supabase Diagnostic Panel</h1>

        {/* Environment Variables */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-slate-700">Environment Variables Check</h2>
          <div className="space-y-3">
            {Object.entries(envInfo).map(([key, value]) => (
              <div key={key} className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-slate-100 pb-2 last:border-0">
                <span className="font-semibold text-slate-600">{key}</span>
                <span className={`font-medium break-all ${
                  value === 'Missing' 
                    ? 'text-red-600 bg-red-50 px-2 py-0.5 rounded' 
                    : 'text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded'
                }`}>
                  {value}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 text-xs text-slate-500 bg-slate-50 p-3 rounded">
            Note: If values are "Missing" in production, ensure .env.production exists and variables start with VITE_.
          </div>
        </div>

        {/* Auth State */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-slate-700">Current Auth Context State</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
             <div className="p-4 bg-slate-50 rounded border border-slate-100">
                <span className="block text-xs text-slate-500 uppercase">Loading State</span>
                <span className="text-lg font-medium">{loading ? 'True' : 'False'}</span>
             </div>
             <div className="p-4 bg-slate-50 rounded border border-slate-100">
                <span className="block text-xs text-slate-500 uppercase">User Authenticated</span>
                <div className="flex items-center gap-2">
                    {user ? <CheckCircle2 className="w-5 h-5 text-emerald-500"/> : <XCircle className="w-5 h-5 text-slate-400"/>}
                    <span className="text-lg font-medium">{user ? 'Yes' : 'No'}</span>
                </div>
             </div>
          </div>
          
          <div className="bg-slate-900 text-slate-50 p-4 rounded-md overflow-auto max-h-60">
            <pre>
              {JSON.stringify({
                userEmail: user?.email || null,
                userId: user?.id || null,
                sessionExpiresAt: session?.expires_at 
                    ? new Date(session.expires_at * 1000).toLocaleString() 
                    : null
              }, null, 2)}
            </pre>
          </div>
        </div>

        {/* Connection Test */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex flex-row items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-700">Database Connection Test</h2>
            <Button onClick={runConnectionTest} size="sm" variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Test Connection
            </Button>
          </div>
          <div className={`p-4 rounded border ${
            testResult?.includes('Success') 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : testResult?.includes('Error') 
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            {testResult || 'Click "Test Connection" to ping the Supabase database...'}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AuthDebug;