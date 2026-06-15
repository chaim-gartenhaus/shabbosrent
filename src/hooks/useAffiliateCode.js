import { useState, useCallback } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';

export function useAffiliateCode() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generateCode = () => {
    // Generate 6 character alphanumeric code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed confusing chars like I, 1, O, 0
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const getOrCreateCode = useCallback(async () => {
    if (!user) return null;
    setLoading(true);
    setError(null);

    try {
      // 1. Check if user already has a code
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('affiliate_code')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') throw profileError;

      if (profile?.affiliate_code) {
        setLoading(false);
        return profile.affiliate_code;
      }

      // 2. Generate unique code
      let isUnique = false;
      let newCode = '';
      let attempts = 0;

      while (!isUnique && attempts < 5) {
        newCode = generateCode();
        const { count } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('affiliate_code', newCode);
        
        if (count === 0) isUnique = true;
        attempts++;
      }

      if (!isUnique) throw new Error('Failed to generate unique code');

      // 3. Save to profile
      // Note: If profile doesn't exist yet (race condition), we might need upsert
      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({ 
          id: user.id, 
          email: user.email,
          affiliate_code: newCode 
        }, { onConflict: 'id' });

      if (updateError) throw updateError;

      setLoading(false);
      return newCode;

    } catch (err) {
      console.error('Error in useAffiliateCode:', err);
      setError(err.message);
      setLoading(false);
      return null;
    }
  }, [user]);

  return {
    getOrCreateCode,
    loading,
    error
  };
}