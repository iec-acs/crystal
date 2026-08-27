import type { CodRecord } from '@/lib/crystal/types';

export const runtime='nodejs';
export const maxDuration=20;

const MAX_BYTES=2_000_000;

function numberish(v:unknown):number|undefined{
  if(v===null||v===undefined)return undefined;
  const m=String(v).match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)return undefined;
  const n=Number(m[0]);return Number.isFinite(n)?n:undefined;
}
function text(v:unknown):string|undefined{if(v===null||v===undefined)return undefined;const s=String(v).trim();return s&&s!=='.'&&s!=='?'?s:undefined;}
function pick(o:Record<string,unknown>,keys:string[]):unknown{for(const k of keys)if(o[k]!==undefined&&o[k]!==null)return o[k];return undefined;}

function mapRecord(raw:Record<string,unknown>):CodRecord|undefined{
  const id=text(pick(raw,['file','id','cod_id','entry','codid']))?.replace(/\.cif$/i,'');
  if(!id||!/^\d{6,8}$/.test(id))return undefined;
  const hasCoord=pick(raw,['has_coordinates','hasCoordinates']);
  return {
    id,
    formula:text(pick(raw,['formula','sum_formula','chemical_formula_sum'])),
    calculatedFormula:text(pick(raw,['calcformula','calc_formula','calculated_formula'])),
    mineral:text(pick(raw,['mineral','mineral_name'])),
    commonName:text(pick(raw,['commonname','common_name','chemname','chemical_name'])),
    spaceGroup:text(pick(raw,['sg','spacegroup','space_group','hm','HM'])),
    spaceGroupNumber:numberish(pick(raw,['sgNumber','sg_number','space_group_number','it_number'])),
    a:numberish(pick(raw,['a'])),b:numberish(pick(raw,['b'])),c:numberish(pick(raw,['c'])),
    alpha:numberish(pick(raw,['alpha','al'])),beta:numberish(pick(raw,['beta','be'])),gamma:numberish(pick(raw,['gamma','ga'])),
    volume:numberish(pick(raw,['vol','volume'])),temperatureK:numberish(pick(raw,['celltemp','cell_temperature','temperature'])),
    authors:text(pick(raw,['authors','author'])),title:text(pick(raw,['title'])),journal:text(pick(raw,['journal'])),year:numberish(pick(raw,['year'])),doi:text(pick(raw,['doi'])),
    hasCoordinates:hasCoord===undefined?true:/^(1|true|yes|y)$/i.test(String(hasCoord)),
  };
}

async function readLimited(response:Response):Promise<string>{
  const len=Number(response.headers.get('content-length')||0);if(len>MAX_BYTES)throw new Error('TOO_MANY_RESULTS');
  if(!response.body)return await response.text();
  const reader=response.body.getReader();const chunks:Uint8Array[]=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;if(value){total+=value.byteLength;if(total>MAX_BYTES){await reader.cancel();throw new Error('TOO_MANY_RESULTS');}chunks.push(value);}}
  const merged=new Uint8Array(total);let offset=0;for(const c of chunks){merged.set(c,offset);offset+=c.byteLength;}
  return new TextDecoder().decode(merged);
}

export async function GET(request:Request){
  const input=new URL(request.url).searchParams;
  const formula=(input.get('formula')||'').trim().slice(0,120);
  const qtext=(input.get('text')||'').trim().slice(0,160);
  const sg=(input.get('spacegroup')||'').trim().slice(0,80);
  const sgn=(input.get('space_group_number')||'').trim();
  const id=(input.get('id')||'').trim();
  if(!formula&&!qtext&&!sg&&!sgn&&!id)return Response.json({error:'Enter a formula, text keyword, space group, IT number, or COD ID.'},{status:400});
  if(id&&!/^\d{6,8}$/.test(id))return Response.json({error:'COD ID must be numeric.'},{status:400});
  if(sgn&&!/^\d{1,3}$/.test(sgn))return Response.json({error:'IT number must be 1–230.'},{status:400});

  const params=new URLSearchParams({format:'json'});
  if(formula)params.set('formula',formula);if(qtext)params.set('text',qtext);if(sg)params.set('spacegroup',sg);if(sgn)params.set('space_group_number',sgn);if(id)params.set('id',id);
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const upstream=await fetch(`https://www.crystallography.net/cod/result?${params.toString()}`,{signal:controller.signal,headers:{accept:'application/json','user-agent':'CrystalAI/0.2 COD teaching workbench'},cache:'no-store'});
    if(!upstream.ok)return Response.json({error:`COD search returned HTTP ${upstream.status}.`},{status:502});
    const body=await readLimited(upstream);
    const json=JSON.parse(body);
    const rows=Array.isArray(json)?json:Array.isArray(json?.results)?json.results:Array.isArray(json?.data)?json.data:[];
    const records=rows.map((r:unknown)=>r&&typeof r==='object'?mapRecord(r as Record<string,unknown>):undefined).filter(Boolean).slice(0,40);
    return Response.json({records,totalReturned:records.length,source:'Crystallography Open Database'});
  }catch(e){
    const msg=e instanceof Error?e.message:String(e);
    if(msg==='TOO_MANY_RESULTS')return Response.json({error:'COD returned too many records for a browser preview. Narrow the formula/text/space-group query.'},{status:413});
    if(msg.includes('aborted'))return Response.json({error:'COD search timed out. Narrow the query and try again.'},{status:504});
    console.error('COD search failed',e);return Response.json({error:'Could not retrieve COD results right now.'},{status:502});
  }finally{clearTimeout(timer);}
}
