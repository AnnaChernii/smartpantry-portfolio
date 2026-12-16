import Parser from "rss-parser";
import type { regexes } from "zod/v4/core";

export type FoodWarning = {
  name: string;
  link: string;
  pubDate: string;
  description: string;
}

export async function loadWarnings(): Promise<FoodWarning[]>{
    const URL_allWarnings = "https://www.lebensmittelwarnung.de/___LMW-Redaktion/RSSNewsfeed/Functions/RssFeeds/rssnewsfeed_Alle_DE.xml";

    const parser = new Parser();
    const feed = await parser.parseURL(URL_allWarnings);

    return( feed.items.map(
        (item) => {return( {
            name: item.title ?? "",
            link: item.link ?? "",
            pubDate: item.pubDate ?? "",
            description: item.contentSnippet ?? ""
        })}));

}

const notFound = -1;

export function containsStrings( s: string, sl: string[]): boolean{
    // Checks, if s contains each string of sl.    
    // Returns true, if sl == [].
    for( const t of sl){
        if( ! s.includes( t)){
            return( false);
        }
    }
    return( true);
}

export function extractString( s: string, start: string, end: string): string | null{
    // Searches in s for the first occurrence of shape
    //    start t end
    // and returns t.
    // end == "" means: up to the end of s.
    const start_i = s.indexOf( start);
    const end_i = (
        end == "" ?
            s.length :
            s.indexOf( end, start_i + start.length)
    );

    let t = null;
    if (start_i !== notFound && end_i !== notFound) {
        t = s.substring(start_i + start.length, end_i).trim();
    }
    return( t);
}

export function occursOnlyOnce( s: string, t:string): boolean{
    // Checks, if s appears exactly once in t.
    return(
        (t.indexOf( s) != notFound) &&
        (t.indexOf( s) == t.lastIndexOf( s))
    )
}

// German date format: dd.mm.yyyy
export const dateFormat: RegExp = /(\d{2})\.(\d{2})\.(\d{4})/; // Only first match
export const dateFormatGlobal: RegExp = /(\d{2})\.(\d{2})\.(\d{4})/g; // All matches

export function occursOnlyOnceRegExp( r: RegExp, s:string): boolean{
    // Checks, if a string of shape r appears exactly once in s.
    const matches = s.match( r);
    return(
        (
            matches ?
                (matches.length == 1) :
                false
        )
    )
};

export function convertDateFormat( s: string): string | null{
    // Convert German date format (31.12.2010) to
    // ISO format: 2010-12-31
    const match = s.match( dateFormat);
    if (match) {
        const [_, dd, mm, yyyy] = match;
        return( `${yyyy}-${mm}-${dd}`)
    }else{
        return( null)
    }
}
