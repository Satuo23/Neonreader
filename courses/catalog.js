'use strict';

// A lesson's title is the same identifier used by the original quiz history.
// No separate enrolment or completion data needs to be saved or synced.
const Courses = (() => {
  const all = typeof module === 'undefined'
    ? [psychologyCourse,economicsCourse,neuroscienceCourse,philosophyCourse,systemsCourse]
    : [require('./psychology'),require('./economics'),require('./neuroscience'),require('./philosophy'),require('./systems')];

  function paths(lang, history) {
    const done = new Map();
    for (const run of history) {
      if (!run.practice && (run.language || 'en') === lang && [0,1,2].includes(run.score)) {
        done.set(run.title,Math.max(done.get(run.title) || 0,run.at || 0));
      }
    }
    return all.map(course => {
      const lessons = course[lang].map(({title,objective,body},i) => ({
        title,objective,body,level:course.levels[i],number:i+1,complete:done.has(title)
      }));
      const next = lessons.find(item => !item.complete);
      const finished = lessons.filter(item => item.complete).length;
      const last = Math.max(0,...lessons.map(item => done.get(item.title) || 0));
      return {id:course.id,name:course.name[lang],icon:course.icon,lessons,finished,next,last};
    });
  }

  function current(paths) {
    return paths.filter(p=>p.finished && p.next).sort((a,b)=>b.last-a.last)[0];
  }
  return {all,paths,current};
})();
if (typeof module !== 'undefined') module.exports = Courses;
