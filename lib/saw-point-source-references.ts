/**
 * Source citations supplied inline by George are displayed below their
 * paragraphs. Only the presentation changes; the approved text is untouched.
 * Actual source URLs come exclusively from pasted links, never generated.
 */
const REFERENCE_START =
  /^(?:Juken(?:’s|'s)?|Wood Central|1News|FICA(?:’s|'s)?|Farmers Weekly|Stats NZ(?:’s|'s)?|Laurie Forestry(?:’s|'s)?|MFAT(?:’s|'s)?|WPMA(?:’s|'s)?|Timberbiz|Napier Port|MPI|MBIE|PF Olsen|Saw Point Issue|NZ Government|New Zealand Government|US Census Bureau|Stuff(?:\s*\/\s*Waikato Times)?|King Country News|Forestry Industry Contractors Association)\b/i;

export function sourcePieces(raw: string): string[] {
  return raw.split(/\s+·\s+|;\s+/).map(s => s.trim()).filter(Boolean);
}
export function visibleSourceText(raw: string): string {
  return raw.replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, "$1");
}
export function splitTrailingSourceReferences(text: string): {paragraph: string; sourcesLine: string}|null {
  // Look only at a sentence ending followed by a recognisable citation.
  // The December editorial uses "sentence. Publisher · Other publisher".
  const boundaries = [...text.matchAll(/\.\s+/g)];
  for(let i=boundaries.length-1;i>=0;i--){
    const boundary=boundaries[i];
    const pos=(boundary.index??0)+boundary[0].length;
    const rawReference=text.slice(pos).trim();
    const first=visibleSourceText(sourcePieces(rawReference)[0]||"").trim();
    if(!REFERENCE_START.test(first) || rawReference.length>250 || !rawReference || /[.!?]$/.test(rawReference))continue;
    // Don't classify another narrative sentence as a source.
    const pieces=sourcePieces(rawReference);
    if(!pieces.length||pieces.some(piece=>visibleSourceText(piece).length>145))continue;
    const label=pieces.length>1?"Sources:":"Source:";
    const narrative=text.slice(0,boundary.index!+1).trim();
    return narrative?{paragraph:narrative,sourcesLine:label+" "+rawReference}:null;
  }
  return null;
}

export type ClipboardSourceLink = { label:string; href:string };
export function extractSourceLinksFromHtml(html:string): ClipboardSourceLink[] {
  // Only used from the browser's paste handler. No network calls.
  if(typeof DOMParser==="undefined")return [];
  const document=new DOMParser().parseFromString(html,"text/html");
  const links:ClipboardSourceLink[]=[];
  document.querySelectorAll("a[href]").forEach(anchor=>{
    const label=anchor.textContent?.trim()||"";
    const href=anchor.getAttribute("href")||"";
    if(!label||!href)return;
    try{
      const url=new URL(href);
      if(url.protocol==="https:"||url.protocol==="http:")links.push({label,href:url.toString()});
    }catch{}
  });
  return links;
}

export function preservePastedSourceLinks(text:string, links:ClipboardSourceLink[]){
  let output=text;
  let applied=0;
  // Mark occurrences in reverse positional order to avoid index shifts.
  // A given link is associated with one occurrence in the pasted text.
  let searchFrom=0;
  const positions:{start:number;end:number;label:string;href:string}[]=[];
  for(const link of links){
    let found=text.indexOf(link.label,searchFrom);
    let matchLabel=link.label;
    if(found<0){
      // Notion sometimes uses straight quotes in the plain clipboard and
      // curly quotes in rich clipboard. Match either while keeping the
      // original plain-text spelling visible to readers.
      const escaped=link.label.replace(/[.*+?^${}()|[\]\\]/g,"\\    const found=text.indexOf(link.label,searchFrom);
    if(found<0)continue;
    const end=found+link.label.length;
    positions.push({start:found,end,label:link.label,href:link.href});
    searchFrom=end;")
        .replace(/[’']/g,"[’']");
      const matcher=new RegExp(escaped,"g");
      matcher.lastIndex=searchFrom;
      const match=matcher.exec(text);
      if(match){found=match.index;matchLabel=match[0];}
    }
    if(found<0)continue;
    const end=found+matchLabel.length;
    positions.push({start:found,end,label:matchLabel,href:link.href});
    searchFrom=end;
  }
  for(let i=positions.length-1;i>=0;i--){
    const p=positions[i];
    output=output.slice(0,p.start)+"["+p.label+"]("+p.href+")"+output.slice(p.end);
    applied++;
  }
  return {text:output,applied,total:links.length};
}
