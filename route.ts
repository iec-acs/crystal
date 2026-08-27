import type { CodRecord } from '@/lib/crystal/types';
import { normalizeCodFormula } from '@/lib/crystal/codFormula';

export const runtime='nodejs';
export const maxDuration=20;

const COD_SEARCH='https://www.crystallography.net/cod/result';
const MAX_LIST_BYTES=750_000;
const MAX_JSON_BYTES=2_000_000;
const PREVIEW_LIMIT=40;

function numberish(v:unknown):number|undefined{if(v===null||v===undefined)return undefined;const m=String(v).match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)return undefined;const n=Number(m[0]);return Number.isFinite(n)?n:undefined;}
function text(v:unknown):string|undefined{if(v===null||v===undefined)return undefined;const s=String(v).trim();return s&&s!=='.'&&s!=='?'?s:undefined;}
function pick(o:Record<string,unknown>,keys:string[]):unknown{for(const k of keys)if(o[k]!==undefined&&o[k]!==null)return o[k];return undefined;}

function codId(raw:Record<string,unknown>):string|undefined{
  const v=text(pick(raw,['file','id','cod_id','entry','codid','cod_number','codnumber']));if(!v)return undefined;
  const m=v.match(/(\d{6,8})(?:\.cif)?$/i);return m?.[1];
}
function mapRecord(raw:Record<string,unknown>):CodRecord|undefined{
  const id=codId(raw);if(!id)return undefined;const hasCoord=pick(raw,['has_coordinates','hasCoordinates','has_coords']);
  return {id,formula:text(pick(raw,['formula','sum_formula','chemical_formula_sum'])),calculatedFormula:text(pick(raw,['calcformula','calc_formula','calculated_formula'])),mineral:text(pick(raw,['mineral','mineral_name'])),commonName:text(pick(raw,['commonname','common_name','chemname','chemical_name'])),spaceGroup:text(pick(raw,['sg','spacegroup','space_group','hm','HM'])),spaceGroupNumber:numberish(pick(raw,['sgNumber','sg_number','space_group_number','it_number'])),a:numberish(pick(raw,['a'])),b:numberish(pick(raw,['b'])),c:numberish(pick(raw,['c'])),alpha:numberish(pick(raw,['alpha','al'])),beta:numberish(pick(raw,['beta','be'])),gamma:numberish(pick(raw,['gamma','ga'])),volume:numberish(pick(raw,['vol','volume'])),temperatureK:numberish(pick(raw,['celltemp','cell_temperature','temperature'])),authors:text(pick(raw,['authors','author'])),title:text(pick(raw,['title'])),journal:text(pick(raw,['journal'])),year:numberish(pick(raw,['year'])),doi:text(pick(raw,['doi'])),hasCoordinates:hasCoord===undefined?true:/^(1|true|yes|y)$/i.test(String(hasCoord)),raw};
}

async function readLimited(response:Response,maxBytes:number):Promise<string>{
  const len=Number(response.headers.get('content-length')||0);if(len>maxBytes)throw new Error('TOO_MANY_RESULTS');if(!response.body)return await response.text();
  const reader=response.body.getReader();const chunks:Uint8Array[]=[];let total=0;while(true){const {done,value}=await reader.read();if(done)break;if(value){total+=value.byteLength;if(total>maxBytes){await reader.cancel();throw new Error('TOO_MANY_RESULTS');}chunks.push(value);}}
  const merged=new Uint8Array(total);let offset=0;for(const c of chunks){merged.set(c,offset);offset+=c.byteLength;}return new TextDecoder().decode(merged);
}

async function codFetch(url:string,accept:string,timeoutMs:number):Promise<Response>{
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    return await fetch(url,{signal:controller.signal,headers:{accept,'user-agent':'CrystalAI/0.3.1 COD preview'},cache:'no-store',redirect:'follow'});
  }finally{clearTimeout(timer);}
}

function buildFilters(input:URLSearchParams){
  const formula=normalizeCodFormula((input.get('formula')||'').slice(0,120));
  const qtext=(input.get('text')||'').trim().slice(0,160);
  const sg=(input.get('spacegroup')||'').trim().slice(0,80);
  const sgn=(input.get('space_group_number')||'').trim();
  const id=(input.get('id')||'').trim();
  if(!formula&&!qtext&&!sg&&!sgn&&!id)throw new Error('EMPTY_QUERY');
  if(id&&!/^\d{6,8}$/.test(id))throw new Error('BAD_ID');
  if(sgn&&(!/^\d{1,3}$/.test(sgn)||Number(sgn)<1||Number(sgn)>230))throw new Error('BAD_SG_NUMBER');
  const params=new URLSearchParams();if(formula)params.set('formula',formula);if(qtext)params.set('text',qtext);if(sg)params.set('spacegroup',sg);if(sgn)params.set('space_group_number',sgn);if(id)params.set('id',id);
  return {params,formula};
}

export async function GET(request:Request){
  let params:URLSearchParams;let formula='';
  try{({params,formula}=buildFilters(new URL(request.url).searchParams));}
  catch(e){const msg=e instanceof Error?e.message:String(e);if(msg==='EMPTY_QUERY')return Response.json({error:'Enter a formula, text keyword, space group, IT number, or COD ID.'},{status:400});if(msg==='BAD_ID')return Response.json({error:'COD ID must be numeric.'},{status:400});if(msg==='BAD_SG_NUMBER')return Response.json({error:'IT number must be 1-230.'},{status:400});throw e;}

  try{
    // Stage 1: ask only for COD IDs. This stays lightweight even for broad metadata queries.
    const listParams=new URLSearchParams(params);listParams.set('format','lst');
    const listResponse=await codFetch(`${COD_SEARCH}?${listParams.toString()}`,'text/plain',9000);
    const listBody=await readLimited(listResponse,MAX_LIST_BYTES);
    if(!listResponse.ok){console.error('COD list HTTP',listResponse.status,listBody.slice(0,300));return Response.json({error:`COD search returned HTTP ${listResponse.status}. Try formula only first.`},{status:502});}
    const ids=[...new Set(listBody.match(/\b\d{6,8}\b/g)||[])];
    if(ids.length===0)return Response.json({records:[],totalMatches:0,totalReturned:0,normalizedFormula:formula,source:'Crystallography Open Database'});

    // Stage 2: fetch metadata only for a bounded preview of exact IDs.
    const previewIds=ids.slice(0,PREVIEW_LIMIT);
    const metaParams=new URLSearchParams({format:'json',id:previewIds.join(',')});
    const metaResponse=await codFetch(`${COD_SEARCH}?${metaParams.toString()}`,'application/json',8000);
    const body=await readLimited(metaResponse,MAX_JSON_BYTES);
    if(!metaResponse.ok){console.error('COD metadata HTTP',metaResponse.status,body.slice(0,300));return Response.json({error:`COD metadata preview returned HTTP ${metaResponse.status}. Try again shortly.`},{status:502});}
    let json:unknown;
    try{json=JSON.parse(body);}catch{console.error('COD non-JSON metadata response',body.slice(0,500));return Response.json({error:'COD returned an unexpected metadata response. Try the search again or narrow the filters.'},{status:502});}
    const root=json as any;const rows=Array.isArray(json)?json:Array.isArray(root?.results)?root.results:Array.isArray(root?.data)?root.data:Array.isArray(root?.records)?root.records:[];
    const records=rows.map((r:unknown)=>r&&typeof r==='object'?mapRecord(r as Record<string,unknown>):undefined).filter(Boolean).slice(0,PREVIEW_LIMIT);
    if(rows.length&&records.length===0){console.error('COD JSON keys not recognized',Object.keys(rows[0]||{}));return Response.json({error:'COD returned records, but Crystal AI could not recognize their metadata format. Please report this result so the adapter can be updated.'},{status:502});}
    return Response.json({records,totalMatches:ids.length,totalReturned:records.length,truncated:ids.length>records.length,normalizedFormula:formula,source:'Crystallography Open Database'});
  }catch(e){
    const msg=e instanceof Error?e.message:String(e);
    if(msg==='TOO_MANY_RESULTS')return Response.json({error:'This COD search is extremely broad. Add a formula, a more specific metadata phrase, or a symmetry filter.'},{status:413});
    if(msg.toLowerCase().includes('abort'))return Response.json({error:'COD search timed out while building the preview. Try a more specific keyword or formula.'},{status:504});
    console.error('COD search failed',e);
    return Response.json({error:'Could not reach COD from the Vercel server right now. The request is safe to retry; formula searches such as NaCl are usually the fastest.'},{status:502});
  }
}
