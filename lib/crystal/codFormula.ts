const ELEMENT_SYMBOLS=[
  'H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr','Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe','Cs','Ba','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','W','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','U','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og'
] as const;

const ELEMENTS=new Set<string>(ELEMENT_SYMBOLS);
const ELEMENTS_LOWER=new Map(ELEMENT_SYMBOLS.map(symbol=>[symbol.toLowerCase(),symbol]));
const COMMON=new Set(['H','C','N','O','F','Na','Mg','Al','Si','P','S','Cl','K','Ca','Fe','Co','Ni','Cu','Zn','Br','Ag','Sn','I','Ba','Pt','Au','Hg','Pb']);
const SYNTHETIC_OR_RARE=new Set(['Tc','Pm','Po','At','Rn','Fr','Ra','Ac','Pa','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og']);

type FormulaPart={symbol:string;count:number};
type Candidate={parts:FormulaPart[];score:number};

function canonicalSymbol(raw:string){return raw.charAt(0).toUpperCase()+raw.slice(1).toLowerCase();}
function cleanCount(raw:string){
  if(!raw)return 1;
  const n=Number(raw);
  return Number.isFinite(n)&&n>0?n:NaN;
}

function parseStandard(compact:string):FormulaPart[]|null{
  if(!compact)return [];
  const parts:FormulaPart[]=[];
  const re=/([A-Z][a-z]?)(\d+(?:\.\d+)?|\.\d+)?/g;
  let at=0;
  for(const match of compact.matchAll(re)){
    if(match.index!==at)return null;
    const symbol=match[1];
    if(!ELEMENTS.has(symbol))return null;
    const count=cleanCount(match[2]||'');
    if(!Number.isFinite(count))return null;
    parts.push({symbol,count});
    at=(match.index||0)+match[0].length;
  }
  return at===compact.length?parts:null;
}

function symbolScore(symbol:string){
  if(SYNTHETIC_OR_RARE.has(symbol))return -4;
  if(COMMON.has(symbol))return 2;
  return 1;
}

function parseCaseInsensitive(compact:string):FormulaPart[]|null{
  const lower=compact.toLowerCase();
  const memo=new Map<number,Candidate|null>();
  const solve=(index:number):Candidate|null=>{
    if(index===lower.length)return {parts:[],score:0};
    if(memo.has(index))return memo.get(index)!;
    if(!/[a-z]/.test(lower[index])){memo.set(index,null);return null;}
    let best:Candidate|null=null;
    for(const width of [2,1]){
      const raw=lower.slice(index,index+width);
      const symbol=ELEMENTS_LOWER.get(raw);
      if(!symbol)continue;
      let j=index+width;
      let countRaw='';
      while(j<lower.length&&/[0-9.]/.test(lower[j]))countRaw+=lower[j++];
      const count=cleanCount(countRaw);
      if(!Number.isFinite(count))continue;
      const tail=solve(j);
      if(!tail)continue;
      const score=tail.score+symbolScore(symbol)-2+(width===2?1.5:0);
      const candidate={parts:[{symbol,count},...tail.parts],score};
      if(!best||candidate.score>best.score)best=candidate;
    }
    memo.set(index,best);
    return best;
  };
  return solve(0)?.parts||null;
}

function parseTokenInsensitive(token:string):FormulaPart[]|null{
  const standard=parseStandard(token);
  if(standard)return standard;
  return parseCaseInsensitive(token);
}

function parseFlexible(raw:string):FormulaPart[]|null{
  const input=raw.trim();
  if(!input)return [];
  const spaced=input.split(/[\s,;]+/).filter(Boolean);
  if(spaced.length>1){
    const all:FormulaPart[]=[];
    for(const token of spaced){
      const parsed=parseTokenInsensitive(token);
      if(!parsed)return null;
      all.push(...parsed);
    }
    return all;
  }
  const compact=input.replace(/\s+/g,'');
  return parseTokenInsensitive(compact);
}

function hillSort(symbols:string[],hasCarbon:boolean){
  return symbols.sort((a,b)=>{
    if(hasCarbon){
      if(a==='C')return -1;
      if(b==='C')return 1;
      if(a==='H')return -1;
      if(b==='H')return 1;
    }
    return a.localeCompare(b);
  });
}

function formatCount(n:number){
  if(Math.abs(n-1)<1e-12)return '';
  return Number.isInteger(n)?String(n):String(Number(n.toFixed(8)));
}

/**
 * Convert forgiving user input to the space-separated Hill notation expected by COD.
 * Examples: NaCl, Na Cl, nacl, cl na, Cl Na -> Cl Na.
 */
export function normalizeCodFormula(raw:string):string{
  const input=raw.trim();
  if(!input)return '';
  const parts=parseFlexible(input);
  if(!parts||!parts.length)return input.replace(/[\s,;]+/g,' ').trim();
  const merged=new Map<string,number>();
  for(const part of parts)merged.set(part.symbol,(merged.get(part.symbol)||0)+part.count);
  const symbols=hillSort([...merged.keys()],merged.has('C'));
  return symbols.map(symbol=>`${symbol}${formatCount(merged.get(symbol)||1)}`).join(' ');
}
