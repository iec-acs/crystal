import type { LiteratureRecord } from '@/lib/crystal/types';

export const runtime='nodejs';
export const maxDuration=20;

function stripHtml(s:string){return s.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();}
function yearOf(item:any):number|undefined{const p=item?.['published-print']?.['date-parts']||item?.['published-online']?.['date-parts']||item?.issued?.['date-parts'];const y=p?.[0]?.[0];return Number.isFinite(Number(y))?Number(y):undefined;}

export async function GET(request:Request){
  const q=(new URL(request.url).searchParams.get('q')||'').trim().slice(0,220);
  if(q.length<2)return Response.json({error:'Enter at least two characters for literature search.'},{status:400});
  const p=new URLSearchParams({'query.bibliographic':q,rows:'8'});
  const mailto=(process.env.CROSSREF_MAILTO||'').trim();if(mailto)p.set('mailto',mailto);
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch(`https://api.crossref.org/works?${p.toString()}`,{signal:controller.signal,headers:{accept:'application/json','user-agent':mailto?`CrystalAI/0.2 (mailto:${mailto})`:'CrystalAI/0.2'},cache:'no-store'});
    if(!r.ok)return Response.json({error:`Crossref returned HTTP ${r.status}. Please retry later.`},{status:r.status===429?429:502});
    const j=await r.json();const items=Array.isArray(j?.message?.items)?j.message.items:[];
    const records:LiteratureRecord[]=items.map((item:any)=>({
      doi:typeof item?.DOI==='string'?item.DOI:undefined,
      title:Array.isArray(item?.title)&&item.title[0]?stripHtml(String(item.title[0])):'Untitled work',
      authors:Array.isArray(item?.author)?item.author.slice(0,12).map((a:any)=>[a?.given,a?.family].filter(Boolean).join(' ')).filter(Boolean):[],
      journal:Array.isArray(item?.['container-title'])&&item['container-title'][0]?stripHtml(String(item['container-title'][0])):undefined,
      year:yearOf(item),
      abstract:typeof item?.abstract==='string'?stripHtml(item.abstract).slice(0,1800):undefined,
      url:typeof item?.URL==='string'?item.URL:undefined,
      citedBy:Number.isFinite(Number(item?.['is-referenced-by-count']))?Number(item['is-referenced-by-count']):undefined,
      type:typeof item?.type==='string'?item.type:undefined,
    }));
    return Response.json({records,source:'Crossref metadata',query:q});
  }catch(e){console.error('Crossref retrieval failed',e);return Response.json({error:'Could not retrieve literature metadata right now.'},{status:502});}finally{clearTimeout(timer);}
}
