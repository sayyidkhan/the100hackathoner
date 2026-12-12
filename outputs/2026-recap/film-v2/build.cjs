const fs=require("fs")
const beats=require('./beats.json')
const assets=['50c','52d','52c','54a','57b','60a','61f','55a','71b','75b','79e','80a','84b','85a']
const scenes=[
['room','SINGAPORE','NOVEMBER 2026','84a','', 'night'],
['fifty','MagiStock','1ST PLACE','50c','50d', 'navy'],
['launch','Prompt & Pixel','1ST  /  TRACK 1','launch.png','','sand'],
['duel','DevDuel','1ST  /  TRACK 2','duel.png','52b','blue'],
['gigs','GigRadar','2ND PLACE','54a','54b','night'],
['call','MediVoice','3RD PLACE','57a','','red'],
['office','Guardian Agent','SPEECHMATICS AWARD','agent.png','60a','plum'],
['sock','Data Center Tycoon','2ND PLACE','racks.jpg','61f','forest'],
['buzo','Buzo 2.0','UCWS  /  TOP 20','55a','66a','navy'],
['private','Kingdom of PAL','TOP 30','71b','71a','night'],
['atlas','Buzo Atlas','BEST VERTICAL SOLUTION','75b','75a','forest'],
['borneo','Long Taa','1ST RUNNER-UP','road.webp','79e','sand'],
['bird','Itachi’s Crow','BEST USE OF GPT-IMAGE-2.5','crow','80a','red'],
['return','AI Voice Hackathon','SINGAPORE','84a','84b','night'],
['stripe','Astranium','1ST PLACE  /  STRIPE','store','85a','forest'],
['book','THE 100 HACKATHONER','2026','57a','87a','sand'],
['end','SAYYID KHAN','SINGAPORE','50a','','night']]
const caps=[
[[0,'They called another','team’s name.'],[2,'Nobody','went up.']],
[[0,'My birthday week.','Hackathon 50.'],[2,'Three AI investors.','First place.']],
[[0,'We automated','the LinkedIn post.']],
[[0,'Then we made','two profiles fight.'],[2,'Same team.','Two first places.']],
[[0,'Gig cancelled?','We checked first.']],
[[0,'I went solo.','My bot took sick calls.']],
[[0,'One hour to build','a stand-in for the boss.']],
[[0,'A data centre game.','My prize?'],[1.5,'','One sock.']],
[[0,'We lost with Buzo.','We tried again.'],[2,'A month later…','Top 20 of 200.']],
[[0,'We made the top 30.','I kept the idea secret.']],
[[0,'We pitched nightlife','to family offices.'],[2,'This time,','Buzo won.']],
[[0,'Six hours off-road.','We built the guide.']],
[[0,'My comic became','a crow over a 3D city.']],
[[0,'Back in that room,','they picked again.'],[2,'The slide','changed.'],[4,'That’s','us.']],
[[0,'A tiny forest.','A Stripe checkout.'],[2,'Our prize?','Four books.']],
[[0,'One win. One loss.','Same pose.'],[2.5,'Can you tell','which one I lost?']],
[[0,'87 down. 13 to go.','One more, can?']]]
let hosts='',clock=0,subs='',count=0
const time=s=>new Date(Math.round(s*1000)).toISOString().slice(11,23).replace('.',',')
const pic=(name,pos='50% 50%')=>'<img alt="" src="assets/'+name+(name.includes('.')?'':'.jpg')+'" style="object-position:'+pos+'">'
const win=(i)=>i>0&&i<15
const css=`
#root{position:absolute;inset:0;overflow:hidden;background:var(--bg);color:var(--ink);--ink:#fff8e9;--hot:#ffbf48;--bg:#0d100f;--muted:#d5c9b5;font-family:Mono,monospace}
#root.navy{--bg:#0a1222} #root.blue{--bg:#101c4e} #root.plum{--bg:#25143d} #root.red{--bg:#34070b} #root.forest{--bg:#051e19} #root.sand{--bg:#f1e9d7;--ink:#191a17;--hot:#ae331b;--muted:#564c42}
#root *{box-sizing:border-box}#root img{width:100%;height:100%;display:block;object-fit:cover}
#root .still,#root .mat,#root .rail,#root .top,#root .type,#root .chip,#root .seal,#root .mask,#root .montage,#root .mid,#root .extra{position:absolute}
#root .top{top:259px;left:100px;right:112px;z-index:7;line-height:1.16}
#root .line{font:32px Mono,monospace;letter-spacing:1px;color:var(--hot);display:flex;align-items:center;gap:22px}
#root .line:before{content:'';width:45px;height:6px;background:currentColor}
#root .name{font:58px Display,Arial;letter-spacing:-3px;margin-top:3px;white-space:nowrap}
#root .mat{left:0;top:377px;width:1080px;height:796px;overflow:hidden;background:#111}
#root .mat.print{top:402px;left:50px;width:980px;height:738px;border:14px solid #fff9ec;box-shadow:0 17px 42px #0006}
#root .mat.square{top:387px;left:161px;width:758px;height:758px;border:11px solid #fff9ec;box-shadow:0 17px 40px #0005}
#root .still{inset:0;overflow:hidden}
#root .type{z-index:8;top:1161px;left:0;width:1080px;padding:41px 114px 14px 62px;background:var(--bg);box-shadow:0 -6px 16px #0001;text-align:center;letter-spacing:-2px}
#root .roman{font:73px/1.12 Display,Arial;letter-spacing:-3px}
#root .it{font:italic 110px/.98 Serif,Georgia;color:var(--hot);letter-spacing:-3px}
#root .chip{top:1420px;font:30px Mono,monospace;letter-spacing:2px;left:86px;color:var(--muted);right:140px;display:flex;justify-content:space-between}
#root .meter{display:flex;position:absolute;top:1489px;left:86px;right:140px;height:8px;gap:10px}
#root .meter i{background:var(--muted);opacity:.24;flex:1}
#root .meter i.done{opacity:1;background:var(--hot)}
#root .hero{position:absolute;left:0;top:377px;width:1080px;height:796px;overflow:hidden;background:var(--bg)}
#root .hero img{position:absolute;max-width:none;height:auto;object-fit:fill}
#root .hero .inside{position:absolute;inset:0;overflow:hidden}
#root .hero.paper{border:12px solid #fff9ec;box-shadow:0 14px 26px #0004}
#root .extra{top:0;left:0;z-index:3} #root .spread{display:flex;gap:14px;margin:0;left:70px;top:378px;width:940px;height:785px;position:absolute}
#root .side{width:463px;height:100%;overflow:hidden;position:relative;border:12px solid #fffaf0;box-shadow:0 12px 25px #0003}
#root .side img{position:absolute;max-width:none;object-fit:fill;height:auto}
#root .side.l img{width:340%;top:-12%;left:-28%}
#root .side.r img{width:182%;top:-2%;left:-14%}
#root .montage{top:379px;left:24px;width:1032px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
#root .montage img,#root .total{height:254px;min-width:0}
#root .total{background:var(--hot);color:#151411;font:55px Display,Arial;display:grid;place-items:center}
#root .seal{font:36px Mono,monospace;left:0;width:100%;bottom:47px;color:var(--muted);text-align:center}
#root video{object-fit:cover}
`
for(let i=0;i<scenes.length;i++){
 const [id,title,res,a,b,bg]=scenes[i], [n,d]=beats[i]
 let html='',tl='',index=0
 let add=(target,from,to,s,dur,ease='power3.out')=>{tl+='tl.fromTo(".'+target+'",'+JSON.stringify(from)+','+JSON.stringify({...to,duration:dur,ease,immediateRender:true})+','+s+');\n'}
 let card=(key,cls='',s=0,angle=0,pos='50% 50%',zoom=1.09,extra='')=>{
 let c='plate'+index++
 let video=key.endsWith('mp4')
 html+='<div class="mat '+cls+' '+c+'" data-layout-allow-overflow style="'+extra+'"><div class="still '+c+'in">'+(video?'<video id="'+id+'-clip'+index+'" class="clip" data-start="'+s+'" data-duration="'+(key==='demo.mp4'?2.4:2.3)+'" data-track-index="'+(index+3)+'" muted playsinline src="assets/'+key+'" style="width:100%;height:100%"></video>':pic(key,pos))+'</div></div>'
 if(s){add(c,{opacity:0,y:cls?130:0,rotation:angle+5,scale:cls?.91:1.06},{opacity:1,y:0,rotation:angle,scale:1},s,video?.12:.28)}
 else if(angle)add(c,{rotation:angle*1.5,scale:1.035},{rotation:angle,scale:1},0,d,'power2.out')
 add(c+'in',{scale:1.005},{scale:zoom},s,Math.max(.3,d-s),'none')
 }
 const line=win(i)?'#'+n+'   /   '+res:res
 html+='<div class="top"><div class="line">'+line+'</div><div class="name" style="font-size:'+(title.length>16?54:58)+'px">'+title+'</div></div>'
 add('top',{x:i?-23:0},{x:0},0,.3)
 const big=(x,pos,start=0,zoom=1.1)=>{
 const key='cover'+index++
 html+='<div class="cover '+key+'" style="position:absolute;inset:0;overflow:hidden">'+pic(x,pos)+'<div style="position:absolute;inset:0;background:linear-gradient(180deg,#080b0dee 0%,#080b0dbb 16%,#080b0d19 29%,#080b0d00 44%,#080b0dd9 59%,#080b0d 84%)"></div></div>'
 add(key+' img',{scale:1},{scale:zoom},start,d-start,'none')
 if(start)add(key,{opacity:0},{opacity:1},start,.16)
 }
 if([0,13].includes(i)){big('84a','42% 44%');html+='<div style="position:absolute;inset:0;background:#090a0caa"></div>'}
 const hero=(file,ratio,left,top,width,start=0,zoom=1.055,paper=false)=>{
  const key='photo'+index++
  const ww=paper?964:1080,hh=paper?774:800,bd=paper?24:0
  const full=(ww-bd)/width
  const x=Math.min(0,Math.max(ww-bd-full,-left*full))
  const y=Math.min(0,Math.max(hh-bd-full/ratio,-top*full/ratio))
  if(full/ratio+1<hh-bd)throw Error('Photo too short '+file)
  html+='<div class="hero '+key+(paper?' paper':'')+'" data-layout-allow-overflow style="width:'+ww+'px;height:'+hh+'px;left:'+((1080-ww)/2)+'px;top:'+(paper?378:375)+'px"><div class="inside"><img alt="" src="assets/'+file+'.jpg" style="width:'+full+'px;left:'+x+'px;top:'+y+'px"></div></div>'
  add(key+' .inside',{scale:zoom<1?1/zoom:1.001},{scale:zoom<1?1:zoom},start,d-start,'none')
  if(start)add(key,{opacity:0,y:paper?50:0},{opacity:1,y:0},start,.14)
  if(paper)add(key,{rotation:-2.1},{rotation:-.65},start,d-start)
 }
 if(i===0){
  card('room.mp4','',0,0,'50% 50%',1.1)
  // The smile is against the top-left edge. Animate the print, never crop the photograph.
  html+='<div class="widePrint" style="position:absolute;left:32px;top:477px;width:1016px;height:582px;border:12px solid #fff9ec;box-shadow:0 14px 26px #0004;background:#fff9ec"><img src="assets/84a.jpg" alt="" style="width:992px;height:558px;object-fit:contain"></div>'
  tl+='tl.set(".plate1",{opacity:0},2);\n'
  add('widePrint',{opacity:0},{opacity:1},1.96,.04,'none')
  add('widePrint',{rotation:-1.7,scale:1.023},{rotation:-.6,scale:1},1.96,2.04,'power2.out')
 }
 if(i===1){
  hero(a,1,.04,.184,.914,0,1.045)
  hero(b,1,.038,.247,.903,1.5,.974,true)
  // Close MagiStock with the Three Magi illustration.
  html+='<div class="magiArt" style="position:absolute;inset:366px 0 740px;background:var(--bg)"><div class="mat square artPrint" style="top:20px">'+pic('50a')+'</div></div>'
  add('magiArt',{opacity:0},{opacity:1},2.72,.08)
  add('artPrint',{rotation:-2.5,scale:.947},{rotation:0,scale:1.005},2.72,1.28,'power2.out')
 }
 if(i===2){hero('52d',1,.203,.48,.591,0,1.02,true)}
 if(i===3){hero('52c',1,0,.508,.765,0,1.03);card('52a','square',2,-2,'50% 50%',1.02)}
 if(i===4){hero('54a',4/3,.172,.318,.495,0,1.055)}
 if(i===5){hero('57b',1440/1085,.032,.20,.48,0,1.045)}
 if(i===6){card(a,'print',0,1);card(b,'square',1.5,-2)}
 if(i===7){card(a,'print',0,-2,'50% 50%',1.065);hero(b,2773/3072,0,0,1,1.5,1.012,true)}
 if(i===8){hero('55a',1,.28,.052,.65,0,1.08);card(b,'print',2,-1,'50% 44%',1.005)}
 if(i===9){hero('71b',3018/2260,.113,.124,.495,0,1.055)}
 if(i===10){hero('75b',1,.254,.245,.516,0,.96,true);card(b,'square',2,2,'50% 50%',1.015)}
 if(i===11){hero('79e',1536/2037,0,.151,1,0,1.045,true)}
 if(i===12){hero('80a',4/3,.167,.006,.72,0,1.055)}
 if(i===13){card('room.mp4');card('demo.mp4','',2);hero(b,1448/815,.247,.200,.564,4,.997);html+='<div class="extra reveal" style="background:#0d100f;top:235px;width:1080px;height:130px;padding:20px 100px;z-index:9"><div class="line">#84   /   BEST USE OF CHATGPT LIVE</div><div class="name">Serverpocalypse</div></div>';add('reveal',{opacity:0},{opacity:1},4,.08)}
 if(i===14){big('store','26% 40%');html+='<div style="position:absolute;inset:0;background:#04161090"></div>';card(a,'print',0,1.5);hero(b,3589/3024,.025,.165,.95,1.5,1.045,true)}
 if(i===15){html+='<div style="position:absolute;left:539px;top:0;bottom:0;width:2px;background:#705b3922;box-shadow:0 0 35px 8px #705b391c"></div>';html+='<div class="spread"><div class="side l">'+pic('57b')+'</div><div class="side r">'+pic(b)+'</div></div>';add('l',{x:-80,rotation:-5},{x:0,rotation:-1},0,.4);add('r',{x:110,rotation:6},{x:0,rotation:1},.24,.4);add('spread',{scale:1.06},{scale:1},.7,3.8,'none')}
 if(i===16){html+='<div class="montage">'+assets.map((x,j)=>j===6?'<div style="overflow:hidden;height:254px;position:relative"><img alt="" src="assets/61f.jpg" style="position:absolute;width:164%;height:auto;left:-26%;top:0"></div>':pic(x,['47% 50%','62% 70%','13% 65%','34% 46%','0% 45%','50% 50%','50% 45%','56% 30%','21% 50%','35% 40%','56% 45%','55% 30%','62% 40%','73% 42%'][j])).join('')+'<div class="total">14</div></div>';add('montage',{scale:1.07},{scale:1},0,.87);html+='<div class="seal" style="bottom:348px">@sayyid.hacks</div>'}
 if(win(i))html+='<div class="meter">'+Array.from({length:14},(_,j)=>'<i class="'+(j<i?'done':'')+'"></i>').join('')+'</div>'
 html+='<div class="chip"><span>'+(win(i)?'WIN   '+String(i).padStart(2,'0')+' / 14':i===16?'39 ENTRIES    /    14 WINS':'THE 100 HACKATHONER')+'</span><span>'+(i===16?'87 / 100':'2026')+'</span></div>'
 caps[i].forEach(([s,x,y],j)=>{
  const end=caps[i][j+1]?.[0]??d
  let z='words'+j
  html+='<div class="clip" id="'+id+'-caption-'+j+'" data-start="'+s+'" data-duration="'+(end-s).toFixed(3)+'" data-track-index="1"><div class="type '+z+'"><div class="roman" style="font-size:'+(x.length>18?61:x.length>13?66:75)+'px">'+x+'</div><div class="it" style="font-size:'+(x?(y.length>20?78:y.length>15?87:100):169)+'px">'+y+'</div></div></div>'
  add(z,{y:6},{y:0},s,.22)
  subs+=(++count)+'\n'+time(clock+s)+' --> '+time(clock+end)+'\n'+[x,y].filter(Boolean).join('\n')+'\n\n'
 })
 const attrs=' data-composition-id="'+id+'" data-width="1080" data-height="1920"'
 fs.writeFileSync('compositions/'+id+'.html','<template><style>'+css.replace(/#root\.(\w+)\{([^}]+)\}/g,(_,k,r)=>k===bg?'#root{'+r+'}':'')+'</style><div id="root" '+attrs+' data-layout-allow-overlap data-layout-allow-overflow>'+html+'</div><script>const tl=gsap.timeline({paused:true});\n'+tl+'window.__timelines["'+id+'"]=tl;</script></template>')
 hosts+='<div class="clip" id="'+id+'" '+attrs+' data-start="'+clock+'" data-duration="'+d+'" data-track-index="1" data-track-kind="graphics" data-composition-src="compositions/'+id+'.html"></div>\n'
 clock+=d
}
fs.writeFileSync('beats.json',JSON.stringify(beats.map(([n,d],i)=>[n,d,caps[i].map(([t,a,b])=>[a,b].filter(Boolean).join(' ')).join(' ')]),null,2))
fs.writeFileSync('../One-More-Can-Instrumental.srt',subs)
fs.writeFileSync('index.html',`<!doctype html><html data-resolution="portrait"><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920"><title>One more, can?</title><script src="assets/gsap.min.js"></script><style>
@font-face{font-family:Display;src:url(assets/display.woff2)}
@font-face{font-family:Mono;src:url(assets/mono.woff2)}
@font-face{font-family:Serif;font-style:italic;src:url(assets/italic.woff2)}
body{margin:0;background:#0d100f}#main{width:1080px;height:1920px;position:relative;overflow:hidden}#main>.clip{position:absolute;inset:0}
</style></head><body><div id="main" data-composition-id="main" data-width="1080" data-height="1920" data-start="0" data-duration="60">
${hosts}<audio id="music" class="clip" data-track-index="2" data-duration="60" data-start="0" src="assets/instrumental.wav"></audio>
</div><script>window.__timelines=window.__timelines||{};window.__timelines.main=gsap.timeline({paused:true});</script></body></html>`)
