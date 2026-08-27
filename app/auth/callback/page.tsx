'use client';

import { useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';

export default function AuthCallbackPage(){
  const [status,setStatus]=useState('Completing sign-in…');

  useEffect(()=>{
    let cancelled=false;
    (async()=>{
      const sb=getSupabase();
      if(!sb){setStatus('Supabase is not configured for this deployment.');return;}
      const url=new URL(window.location.href);
      const hash=new URLSearchParams(window.location.hash.replace(/^#/,''));
      const authError=url.searchParams.get('error_description')||hash.get('error_description')||url.searchParams.get('error')||hash.get('error');
      if(authError){setStatus(decodeURIComponent(authError));return;}

      // Support an authorization-code callback if Supabase returns one.
      const code=url.searchParams.get('code');
      if(code){
        const {error}=await sb.auth.exchangeCodeForSession(code);
        if(error){setStatus(`Sign-in failed: ${error.message}`);return;}
      }

      // For the normal browser magic-link/implicit flow, supabase-js parses the
      // URL fragment automatically. Give it a brief moment before reading session.
      for(let i=0;i<20&&!cancelled;i++){
        const {data,error}=await sb.auth.getSession();
        if(error){setStatus(`Sign-in failed: ${error.message}`);return;}
        if(data.session){
          setStatus('Signed in. Returning to Crystal AI…');
          window.setTimeout(()=>window.location.replace('/'),350);
          return;
        }
        await new Promise(r=>setTimeout(r,100));
      }
      if(!cancelled)setStatus('The link opened, but no session was created. Request a new magic link and check the Supabase Auth logs for the exact error.');
    })();
    return()=>{cancelled=true;};
  },[]);

  return <main className="authCallback"><div className="authCallbackCard"><div className="aiOrb">◆</div><h1>Crystal AI</h1><p>{status}</p><a href="/">Return to app</a></div></main>;
}
