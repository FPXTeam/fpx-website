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
    if(!/(?:report|update|release|breakdown|figures|statement|announcement|information|agreement|annual report|product details|\b(?:August|September|October|November|December|January|February|March|April|May|June|July)\b)/i.test(visibleSourceText(rawReference)))continue;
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
  let searchFrom=0;
  const positions:{start:number;end:number;label:string;href:string}[]=[];
  // A normalised index lookup handles Notion using typographic apostrophes
  // in rich text and straight apostrophes in text/plain without altering
  // the user's actual letters or character positions.
  const normalise=(value:string)=>value.replace(/[’']/g,"'");
  const normalisedText=normalise(text);
  for(const link of links){
    const found=normalisedText.indexOf(normalise(link.label),searchFrom);
    if(found<0)continue;
    const end=found+link.label.length;
    const originalLabel=text.slice(found,end);
    positions.push({start:found,end,label:originalLabel,href:link.href});
    searchFrom=end;
  }
  // Apply from right to left so the offsets of earlier links do not shift.
  for(let i=positions.length-1;i>=0;i--){
    const p=positions[i];
    output=output.slice(0,p.start)+"["+p.label+"]("+p.href+")"+output.slice(p.end);
    applied++;
  }
  return {text:output,applied,total:links.length};
}
