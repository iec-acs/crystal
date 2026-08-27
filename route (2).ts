export const runtime='nodejs';
export const maxDuration=20;

const MAX_BYTES=2_000_000;

export async function GET(request:Request){
  const id=(new URL(request.url).searchParams.get('id')||'').trim();
  if(!/^\d{6,8}$/.test(id))return new Response('Invalid COD ID.',{status:400});
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch(`https://www.crystallography.net/cod/${id}.cif`,{signal:controller.signal,headers:{accept:'chemical/x-cif,text/plain','user-agent':'CrystalAI/0.2 COD teaching workbench'},cache:'no-store'});
    if(!r.ok)return new Response(`COD CIF returned HTTP ${r.status}.`,{status:502});
    const len=Number(r.headers.get('content-length')||0);if(len>MAX_BYTES)return new Response('COD CIF exceeds the 2 MB app limit.',{status:413});
    const text=await r.text();if(text.length>MAX_BYTES)return new Response('COD CIF exceeds the 2 MB app limit.',{status:413});
    return new Response(text,{headers:{'content-type':'chemical/x-cif; charset=utf-8','cache-control':'public, max-age=3600'}});
  }catch(e){console.error('COD CIF fetch failed',e);return new Response('Could not retrieve this COD CIF right now.',{status:502});}finally{clearTimeout(timer);}
}
