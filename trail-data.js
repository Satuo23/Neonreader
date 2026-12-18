'use strict';

// Story chapter numbers are stable in each edition. They are intentionally
// separate from the question IDs used by the retired 9.0–9.2 catalogue.
const TrailData = (()=>{
  const titles=typeof InvestigationBooks!=='undefined'?InvestigationBooks:[];
  const build=lang=>titles.flatMap(book=>book.chapters.map((part,i)=>{
    const {title:seriesTitle,kicker:topic,teaser}=book[lang];
    const chapter=part[lang];
    return {...chapter,series:book.id,seriesTitle,topic,teaser,part:i+1,
      total:book.chapters.length,sources:part.sources,
      // Compatibility with a reader overlay still running the previous code.
      doors:[]};
  }));
  return {en:build('en'),tr:build('tr')};
})();
