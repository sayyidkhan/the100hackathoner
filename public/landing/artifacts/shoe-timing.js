export const TRIBUTES=Object.freeze([
 {name:'MoMo',years:'2010 — 2018',type:'Nike Air Max',quote:'Resting in God’s Garden',color:0xe31e41,story:'A rainstorm and a torn toe ended years of exams, sports days and everyday memories.'},
 {name:'ZuZu',years:'2012 — 2016',type:'Nike Air Max',quote:'Resting in Shoe Heaven',color:0x00a06d,story:'ZuZu’s original tribute: “Resting in Shoe Heaven.” Remembered by Zack.'},
 {name:'BuBu',years:'2007 — 2010',type:'Nike Air Jordan',quote:'Resting in Basketball Heaven',color:0x235fea,story:'BuBu’s original tribute: “Resting in Basketball Heaven.” Remembered by Zack.'}
]);
// Reveal the collection first. Each story then gets a full reading interval.
export const SHOE_STARTS=Object.freeze([0,.8,1.6]);
const OPEN_SECONDS=.6;
export const MANUAL_OPEN_SECONDS=.4;
export const REVEAL_SECONDS=2.25;
const STORY_SECONDS=7;
const CLOSE_START=REVEAL_SECONDS+TRIBUTES.length*STORY_SECONDS;
const CLOSE_SECONDS=2.25;
export const SHOE_CYCLE=CLOSE_START+CLOSE_SECONDS;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function shoeMoment(time,selected=null){
 const t=time<0?((time%SHOE_CYCLE)+SHOE_CYCLE)%SHOE_CYCLE:time%SHOE_CYCLE;
 const overview=selected===3;
 const closing=selected===null&&t>=CLOSE_START,opening=selected===null&&t<REVEAL_SECONDS;
 const index=selected??(opening||closing?-1:Math.floor((t-REVEAL_SECONDS)/STORY_SECONDS));
 const openness=SHOE_STARTS.map((start,i)=>{
   if(overview)return 1;
   if(selected!==null)return i===selected?ease(time/MANUAL_OPEN_SECONDS):0;
   return ease((t-start)/OPEN_SECONDS)*(1-ease((t-CLOSE_START)/CLOSE_SECONDS));
 });
 const tribute=TRIBUTES[Math.max(0,Math.min(index,2))];
 return {t,index,overview,openness,phase:overview?'overview':opening?'opening':closing?'closing':'tribute',
 step:opening?'00 / 03':closing||overview?'03 / 03':`0${index+1} / 03`,
 title:opening?'Every pair has a story':closing?'Forever remembered':overview?'Every shoe has a story':`${tribute.name} · ${tribute.years}`,
 detail:opening?'Three pairs. Three memories.':closing?'A farewell for the shoes, a place to keep their stories.':overview?'MoMo, ZuZu and BuBu: all three tributes from Zack’s original collection.':tribute.story,
 tone:closing?'complete':'thinking'};
}
