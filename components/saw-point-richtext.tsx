import type { ReactNode } from "react";

/**
 * Render only the emphasis and hyperlinks explicitly present in the approved
 * article text. No automatic sourcing, link guessing, or copy rewriting.
 */
export function approvedInline(text: string): ReactNode[] {
  const output: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) output.push(text.slice(last, start));
    if (match[2]) output.push(<strong key={index++}>{approvedInline(match[2])}</strong>);
    else if (match[3]) output.push(<em key={index++}>{match[3]}</em>);
    else if (match[4] && match[5]) {
      let valid = false;
      try {
        const url = new URL(match[5]);
        valid = url.protocol === "https:" || url.protocol === "http:";
      } catch {}
      output.push(valid
        ? <a key={index++} href={match[5]} target="_blank" rel="noopener noreferrer">{match[4]}</a>
        : match[0]);
    }
    last = start + match[0].length;
  }
  if (last < text.length) output.push(text.slice(last));
  return output;
}

export type PositionedSource = {
  afterParagraphIndex: number;
  sourceLabel: string;
  sources: {text:string;href:string}[];
};

function renderSources(source: PositionedSource, key:string) {
  return <div key={key} className="spn-sources spwp-article-source">
    <strong>{source.sourceLabel}</strong>{" "}
    {source.sources.map((ref,index)=><span key={index}>
      {ref.href
        ? <a href={ref.href} target="_blank" rel="noopener noreferrer">{ref.text}</a>
        : ref.text}
      {index < source.sources.length - 1 ? " · " : ""}
    </span>)}
  </div>;
}

export function approvedParagraphs(paras: string[], positions?: PositionedSource[]): ReactNode[] {
  const out: ReactNode[] = [];
  const after = (index:number) => {
    positions?.filter(block => block.afterParagraphIndex === index)
      .forEach((source,i)=>out.push(renderSources(source,"source-"+index+"-"+i)));
  };
  for (let i = 0; i < paras.length;) {
    if (/^\s*[-•]\s+/.test(paras[i])) {
      const bullets: string[] = [];
      const first = i;
      while (i < paras.length && /^\s*[-•]\s+/.test(paras[i])) {
        bullets.push(paras[i++].replace(/^\s*[-•]\s+/, ""));
      }
      out.push(<ul key={"list-"+first} className="spn-original-bullets">
        {bullets.map((text,j)=><li key={j}>{approvedInline(text)}</li>)}
      </ul>);
      for(let j=first;j<i;j++)after(j);
    } else {
      out.push(<p key={"para-"+i}>{approvedInline(paras[i])}</p>);
      after(i);
      i++;
    }
  }
  return out;
}
