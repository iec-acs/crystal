import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null | undefined;

export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function canonicalSiteUrl() {
  const configured=(process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/$/,'');
  if(configured) return configured;
  if(typeof window!=='undefined') return window.location.origin;
  return '';
}

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  cached=url&&key?createSupabaseClient(url,key,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
  }):null;
  return cached;
}
