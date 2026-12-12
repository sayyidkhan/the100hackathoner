const fs=require("fs")
const beats=require('./beats.json')
const assets=['50a','52d','52b','54a','57a','60a','61a','66a','71b','75b','79e','80a','84b','85a']
const scenes=[
['room','SINGAPORE','NOVEMBER 2026','84a','', 'night'],
['fifty','MagiStock','1ST PLACE','50a','', 'navy'],
['launch','Prompt & Pixel','1ST  /  TRACK 1','launch.png','','sand'],
['duel','DevDuel','1ST  /  TRACK 2','duel.png','52b','blue'],
['gigs','GigRadar','2ND PLACE','54a','54b','night'],
['call','MediVoice','3RD PLACE','57a','','red'],
['office','Guardian Agent','SPEECHMATICS AWARD','agent.png','60a','plum'],
['sock','Data Center Tycoon','2ND PLACE','racks.jpg','61a','forest'],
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
[[0,'Another team’s','name.'],[1.82,'Nobody','went up.']],
[[0,'Birthday','week.'],[1.08,'Hackathon','fifty.'],[2.45,'First','place.']],
[[0,'We automated','LinkedIn posts.']],
[[0,'Made profiles','fight.'],[2,'Won both','tracks.']],
[[0,'Our apps','found gigs,']],
[[0,'took','sick calls,']],
[[0,'even covered','for the boss.']],
[[0,'My game','won me…'],[2.38,'','a sock.']],
[[0,'Buzo','lost.'],[1.27,'We tried','again.'],[2.63,'Top','twenty.']],
[[0,'Our secret','project?'],[1.46,'Top','thirty.']],
[[0,'We pitched nightlife','to family offices.'],[2.66,'Buzo','won.']],
[[0,'We built a guide','to Long Taa.']],
[[0,'My comic','became a crow.']],
[[0,'Back in that room,','they picked again.'],[2.78,'The slide','changed.'],[4.44,'That’s','us.']],
[[0,'A tiny forest','won us four books.']],
[[0,'First page','of my book.'],[2.49,'Which one','did I lose?']],
[[0,'Eighty-seven','down.'],[.97,'One more,','can?']]]
let hosts='',clock=0,subs='',count=0
const time=s=>new Date(Math.round(s*1000)).toISOString().slice(11,23).replace('.',',')
const pic=(name,pos='50% 50%')=>'<img alt="" src="assets/'+name+(name.includes('.')?'':'.jpg')+'" style="object-position:'+pos+'">'
const win=(i)=>i>0&&i<15
const css=`
#root{position:absolute;inset:0;overflow:hidden;background:var(--bg);color:var(--ink);--ink:#fff8e9;--hot:#ffbf48;--bg:#0d100f;--muted:#d5c9b5;font-family:Mono,monospace}
#root.navy{--bg:#0a1222} #root.blue{--bg:#101c4e} #root.plum{--bg:#25143d} #root.red{--bg:#34070b} #root.forest{--bg:#051e19} #root.sand{--bg:#f1e9d7;--ink:#191a17;--hot:#ae331b;--muted:#564c42}
#root *{box-sizing:border-box}#root img{width:100%;height:100%;display:block;object-fit:cover}
#root .still,#root .mat,#root .rail,#root .top,#root .type,#root .chip,#root .seal,#root .mask,#root .montage,#root .mid,#root .extra{position:absolute}
#root .top{top:197px;left:112px;right:128px;z-index:7;line-height:1.16}
#root .line{font:32px Mono,monospace;letter-spacing:1px;color:var(--hot);display:flex;align-items:center;gap:22px}
#root .line:before{content:'';width:45px;height:6px;background:currentColor}
#root .name{font:66px Display,Arial;letter-spacing:-3px;margin-top:11px;white-space:nowrap}
#root .mat{left:0;top:375px;width:1080px;height:696px;overflow:hidden;background:#111}
#root .mat.print{top:378px;left:70px;width:940px;height:690px;border:14px solid #fff9ec;box-shadow:0 17px 42px #0006}
#root .mat.square{top:355px;left:174px;width:730px;height:730px;border:11px solid #fff9ec;box-shadow:0 17px 40px #0005}
#root .still{inset:0;overflow:hidden}
#root .type{z-index:8;top:1110px;left:85px;width:880px;text-align:center;letter-spacing:-2px}
#root .roman{font:73px/1.12 Display,Arial;letter-spacing:-3px}
#root .it{font:italic 110px/.98 Serif,Georgia;color:var(--hot);letter-spacing:-3px}
#root .rail{display:flex;gap:12px;left:-220px;top:1484px;height:312px;padding:19px 0;border-top:2px solid #90867066;border-bottom:2px solid #90867066}
#root .rail img{width:303px;opacity:.61}
#root .chip{top:1396px;font:30px Mono,monospace;letter-spacing:3px;left:110px;color:var(--muted);right:112px;display:flex;justify-content:space-between}
#root .extra{top:0;left:0;z-index:3} #root .spread{display:flex;gap:14px;margin:0;left:70px;top:381px;width:940px;height:690px;position:absolute}
#root .side{width:463px;height:100%;overflow:hidden;position:relative;border:12px solid #fffaf0;box-shadow:0 12px 25px #0003}
#root .side img{position:absolute;max-width:none;object-fit:fill;height:auto}
#root .side.l img{width:305%;top:-15%;left:-39%}
#root .side.r img{width:164%;top:-4%;left:-9%}
#root .montage{top:355px;left:-35px;width:1150px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
#root .montage img,#root .total{height:230px;min-width:0}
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
 html+='<div class="top"><div class="line">'+line+'</div><div class="name" style="font-size:'+(title.length>16?60:66)+'px">'+title+'</div></div>'
 add('top',{x:i?-23:0},{x:0},0,.3)
 const big=(x,pos,start=0,zoom=1.1)=>{
 const key='cover'+index++
 html+='<div class="cover '+key+'" style="position:absolute;inset:0;overflow:hidden">'+pic(x,pos)+'<div style="position:absolute;inset:0;background:linear-gradient(180deg,#080b0dee 0%,#080b0dbb 16%,#080b0d19 29%,#080b0d00 44%,#080b0dd9 59%,#080b0d 84%)"></div></div>'
 add(key+' img',{scale:1},{scale:zoom},start,d-start,'none')
 if(start)add(key,{opacity:0},{opacity:1},start,.16)
 }
 if([0,13].includes(i)){big('84a','42% 44%');html+='<div style="position:absolute;inset:0;background:#090a0caa"></div>'}
 if(i===0){card('room.mp4','',0,0,'50% 50%',1.16);card('84a','print',2.22,-2)}
 if(i===1){card('50a','square',0,-3,'50% 50%',1.04)}
 if(i===2){card(a,'print',0,2);card('52d','square',1.18,-3,'50% 68%',1.03)}
 if(i===3){card(a);card(b,'square',1.17,3,'50% 70%',1.02);card('52a','square',2.35,-3,'50% 50%',1.01)}
 if(i===4){card('54b','print',0,-2);card('54a','print',.74,1.3,'50% 44%',1.02)}
 if(i===5){big(a,'15% 50%',0,1.045)}
 if(i===6){card(b,'square',0,4);card(a,'print',.8,-2)}
 if(i===7){card(b,'square',0,3);card(a,'print',1.4,-2,'50% 50%',1.08)}
 if(i===8){big(a,'68% 48%');card('buzo','print',1.3,-3);card(b,'print',2.52,1,'50% 44%',1.005)}
 if(i===9){card('71a','print',0,-2);card('71b','print',1.3,2,'50% 45%',1.02)}
 if(i===10){card(a,'square',0,-3);card(b,'square',1.9,2,'50% 50%',1.015)}
 if(i===11){card(a);card('79e','square',.68,-5,'50% 38%');card('79c','square',1.86,4)}
 if(i===12){card(a);big(b,'50% 40%',1.05,1.045)}
 if(i===13){card('room.mp4');card('demo.mp4','',2.14);card(b,'print',4.37,-2,'50% 49%',1.02);html+='<div class="extra reveal" style="background:#0d100f;top:177px;width:1080px;height:181px;padding:20px 110px;z-index:9"><div class="line">#84   /   BEST USE OF CHATGPT LIVE</div><div class="name">Serverpocalypse</div></div>';add('reveal',{opacity:0},{opacity:1},4.07,.12)}
 if(i===14){big('store','26% 40%');html+='<div style="position:absolute;inset:0;background:#04161090"></div>';card(a,'print',0,1.5);card(b,'print',1.3,-2,'50% 58%',1.03)}
 if(i===15){html+='<div style="position:absolute;left:539px;top:0;bottom:0;width:2px;background:#705b3922;box-shadow:0 0 35px 8px #705b391c"></div>';html+='<div class="spread"><div class="side l">'+pic(a)+'</div><div class="side r">'+pic(b)+'</div></div>';add('l',{x:-80,rotation:-5},{x:0,rotation:-1},0,.4);add('r',{x:110,rotation:6},{x:0,rotation:1},.24,.4);add('spread',{scale:1.06},{scale:1},.7,3.8,'none')}
 if(i===16){html+='<div class="montage">'+assets.map(x=>pic(x)).join('')+'<div class="total">14</div></div>';add('montage',{scale:1.31},{scale:1},0,.87);html+='<div class="seal" style="bottom:345px">@sayyid.hacks</div>'}
 const strip=Array.from({length:7},(_,j)=>assets[(i+j+10)%14])
 if(![0,5,8,12,13,14,15,16].includes(i))html+='<div class="rail" data-layout-allow-overflow>'+strip.map(x=>pic(x)).join('')+'</div>'
 if(![0,5,8,12,13,14,15,16].includes(i))add('rail',{x:i%2?-280:0},{x:i%2?0:-280},0,d,'none')
 html+='<div class="chip" style="'+([0,5,8,12,13,14,15].includes(i)?'border-top:2px solid #9995;padding-top:26px':'')+'"><span>'+(win(i)?'WIN   '+String(i).padStart(2,'0')+' / 14':i===16?'39 ENTRIES    /    14 WINS':'ONE MORE, CAN?')+'</span><span>'+(i===16?'87 / 100':'2026')+'</span></div>'
 caps[i].forEach(([s,x,y],j)=>{
  const end=caps[i][j+1]?.[0]??d
  let z='words'+j
  html+='<div class="clip" id="'+id+'-caption-'+j+'" data-start="'+s+'" data-duration="'+(end-s).toFixed(3)+'" data-track-index="1"><div class="type '+z+'"><div class="roman" style="font-size:'+(x.length>16?62:x.length>13?69:78)+'px">'+x+'</div><div class="it" style="font-size:'+(x?(y.length>15?93:113):169)+'px">'+y+'</div></div></div>'
  add(z,{y:15},{y:0},s,.22)
  subs+=(++count)+'\n'+time(clock+s)+' --> '+time(clock+end)+'\n'+[x,y].filter(Boolean).join('\n')+'\n\n'
 })
 const attrs=' data-composition-id="'+id+'" data-width="1080" data-height="1920"'
 fs.writeFileSync('compositions/'+id+'.html','<template><style>'+css.replace(/#root\.(\w+)\{([^}]+)\}/g,(_,k,r)=>k===bg?'#root{'+r+'}':'')+'</style><div id="root" '+attrs+' data-layout-allow-overlap data-layout-allow-overflow>'+html+'</div><script>const tl=gsap.timeline({paused:true});\n'+tl+'window.__timelines["'+id+'"]=tl;</script></template>')
 hosts+='<div class="clip" id="'+id+'" '+attrs+' data-start="'+clock+'" data-duration="'+d+'" data-track-index="1" data-track-kind="graphics" data-composition-src="compositions/'+id+'.html"></div>\n'
 clock+=d
}
fs.writeFileSync('../One-More-Can.srt',subs)
fs.writeFileSync('index.html',`<!doctype html><html data-resolution="portrait"><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920"><title>One more, can?</title><script src="assets/gsap.min.js"></script><style>
@font-face{font-family:Display;src:url(assets/display.woff2)}
@font-face{font-family:Mono;src:url(assets/mono.woff2)}
@font-face{font-family:Serif;font-style:italic;src:url(assets/italic.woff2)}
body{margin:0;background:#0d100f}#main{width:1080px;height:1920px;position:relative;overflow:hidden}#main>.clip{position:absolute;inset:0}
</style></head><body><div id="main" data-composition-id="main" data-width="1080" data-height="1920" data-start="0" data-duration="60">
${hosts}<audio id="voice" class="clip" data-track-index="2" data-duration="60" data-start="0" src="assets/voice.wav"></audio>
<audio id="score" class="clip" data-track-index="3" data-duration="60" data-start="0" src="assets/score.wav"></audio>
</div><script>window.__timelines=window.__timelines||{};window.__timelines.main=gsap.timeline({paused:true});</script></body></html>`)
