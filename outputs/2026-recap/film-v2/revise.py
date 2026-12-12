from pathlib import Path
s=Path('../film/build.cjs').read_text().replace("assets=['50a','52d','52b','54a','57a','60a','61a','66a','71b','75b','79e','80a','84b','85a']","assets=['50a','52d','52c','54a','57b','60a','61a','55a','71b','75b','79e','80a','84b','85a']")
def replace(a,b,t):
 global s
 s=s[:s.index(a)]+t+s[s.index(b,s.index(a)):]
replace("const caps=","let hosts=",'''const caps=[
[[0,'They called another','team’s name.'],[2,'Nobody','went up.']],
[[0,'My birthday week.','Hackathon 50.'],[2,'Three AI investors.','First place.']],
[[0,'We automated','the LinkedIn post.']],
[[0,'Then we made','two profiles fight.'],[2,'Same team.','Two first places.']],
[[0,'Gig cancelled?','We checked first.']],
[[0,'I went solo.','My bot took sick calls.']],
[[0,'One hour to build','a stand-in for the boss.']],
[[0,'I built a data centre','game. My prize?'],[1.5,'','One sock.']],
[[0,'We lost with Buzo.','We tried again.'],[2,'A month later…','Top 20 of 200.']],
[[0,'We made the top 30.','The idea’s still secret.']],
[[0,'We pitched nightlife','to family offices.'],[2,'This time,','Buzo won.']],
[[0,'Six hours by 4WD.','We built the guide.']],
[[0,'My comic became','a crow over a 3D city.']],
[[0,'Back in that room,','they picked again.'],[2,'The slide','changed.'],[4,'That’s','us.']],
[[0,'We brought a forest','to a payments hackathon.'],[2,'Our prize?','Four books.']],
[[0,'One win. One loss.','Same two thumbs up.'],[2.5,'For my book…','which one did I lose?']],
[[0,'87 down. 13 to go.','One more, can?']]]
''')
replace('#root .rail{','#root .extra{','''#root .chip{top:1522px;font:30px Mono,monospace;letter-spacing:2px;left:86px;color:var(--muted);right:140px;display:flex;justify-content:space-between}
#root .meter{display:flex;position:absolute;top:1594px;left:86px;right:140px;height:8px;gap:10px}
#root .meter i{background:var(--muted);opacity:.24;flex:1}
#root .meter i.done{opacity:1;background:var(--hot)}
#root .hero{position:absolute;left:0;top:363px;width:1080px;height:896px;overflow:hidden;background:var(--bg)}
#root .hero img{position:absolute;max-width:none;height:auto;object-fit:fill}
#root .hero .inside{position:absolute;inset:0;overflow:hidden}
#root .hero.paper{border:12px solid #fff9ec;box-shadow:0 14px 26px #0004}
''')
s=s.replace("top:1110px;left:85px;width:880px","top:1298px;left:55px;width:930px").replace('top:1396px','top:1522px').replace("top:381px;width:940px;height:690px","top:367px;width:940px;height:875px").replace('width:305%;top:-15%;left:-39%', 'width:375%;top:-17%;left:-60%').replace('width:164%;top:-4%;left:-9%', 'width:193%;top:-2%;left:-16%').replace("top:355px;left:-35px;width:1150px","top:386px;left:24px;width:1032px").replace('height:230px;min-width:0','height:273px;min-width:0')
s=s.replace('left:112px;right:128px','left:86px;right:112px').replace('top:375px;width:1080px;height:696px','top:363px;width:1080px;height:896px').replace('top:378px;left:70px;width:940px;height:690px','top:411px;left:43px;width:994px;height:790px').replace('top:355px;left:174px;width:730px;height:730px','top:366px;left:96px;width:888px;height:888px')
replace(" if(i===0){card"," if(i===15){",''' const hero=(file,ratio,left,top,width,start=0,zoom=1.055,paper=false)=>{
  const key='photo'+index++
  const ww=paper?964:1080,hh=paper?859:896,bd=paper?24:0
  const full=(ww-bd)/width
  const x=Math.min(0,Math.max(ww-bd-full,-left*full))
  const y=Math.min(0,Math.max(hh-bd-full/ratio,-top*full/ratio))
  if(full/ratio+1<hh-bd)throw Error('Photo too short '+file)
  html+='<div class="hero '+key+(paper?' paper':'')+'" data-layout-allow-overflow style="width:'+ww+'px;height:'+hh+'px;left:'+((1080-ww)/2)+'px;top:'+(paper?381:363)+'px"><div class="inside"><img alt="" src="assets/'+file+'.jpg" style="width:'+full+'px;left:'+x+'px;top:'+y+'px"></div></div>'
  add(key+' .inside',{scale:zoom<1?1/zoom:1.001},{scale:zoom<1?1:zoom},start,d-start,'none')
  if(start)add(key,{opacity:0,y:paper?50:0},{opacity:1,y:0},start,.14)
  if(paper)add(key,{rotation:-2.1},{rotation:-.65},start,d-start)
 }
 if(i===0){card('room.mp4','',0,0,'50% 50%',1.1);hero('84a',16/9,.18,.02,.628,2,.96,true)}
 if(i===1){card('50a','square',0,-1,'50% 50%',1.055)}
 if(i===2){hero('52d',1,.19,.405,.65,0,1.05,true)}
 if(i===3){hero('52c',1,0,.44,.82,0,1.09);card('52a','square',2,-2,'50% 50%',1.02)}
 if(i===4){hero('54b',4/3,.36,.1,.64,0,.96)}
 if(i===5){hero('57b',1440/1085,.032,.20,.48,0,1.045)}
 if(i===6){card(a,'print',0,1);card(b,'square',1.5,-2)}
 if(i===7){card(a,'print',0,-2,'50% 50%',1.065);card(b,'square',1.5,2,'50% 40%',1.01)}
 if(i===8){hero('55a',1,.28,.052,.65,0,1.08);card(b,'print',2,-1,'50% 44%',1.005)}
 if(i===9){hero('71b',3018/2260,.125,.20,.475,0,1.12)}
 if(i===10){hero('75b',1,.254,.245,.516,0,.96,true);card(b,'square',2,2,'50% 50%',1.015)}
 if(i===11){hero('79e',1536/2037,0,.141,1,0,1.045,true)}
 if(i===12){hero('80a',4/3,.167,.006,.72,0,1.055)}
 if(i===13){card('room.mp4');card('demo.mp4','',2);hero(b,1448/815,.192,.314,.455,4,.95);html+='<div class="extra reveal" style="background:#0d100f;top:177px;width:1080px;height:181px;padding:20px 86px;z-index:9"><div class="line">#84   /   BEST USE OF CHATGPT LIVE</div><div class="name">Serverpocalypse</div></div>';add('reveal',{opacity:0},{opacity:1},4,.08)}
 if(i===14){big('store','26% 40%');html+='<div style="position:absolute;inset:0;background:#04161090"></div>';card(a,'print',0,1.5);hero(b,3589/3024,.27,.179,.62,1.5,1.04,true)}
''')
s=s.replace("pic(a)+'</div><div class=\"side r", "pic('57b')+'</div><div class=\"side r")
s=s.replace("assets.map(x=>pic(x))","assets.map((x,j)=>pic(x,['50% 50%','62% 70%','13% 65%','34% 46%','0% 45%','50% 50%','50% 45%','56% 30%','21% 50%','35% 40%','56% 45%','55% 30%','62% 40%','73% 42%'][j]))").replace("scale:1.31","scale:1.07").replace("bottom:345px","bottom:275px")
replace(' const strip=',' caps[i].forEach', ''' if(win(i))html+='<div class="meter">'+Array.from({length:14},(_,j)=>'<i class="'+(j<i?'done':'')+'"></i>').join('')+'</div>'
 html+='<div class="chip"><span>'+(win(i)?'WIN   '+String(i).padStart(2,'0')+' / 14':i===16?'39 ENTRIES    /    14 WINS':'THE 100 HACKATHONER')+'</span><span>'+(i===16?'87 / 100':'2026')+'</span></div>'
''')
s=s.replace('x.length>16?62:x.length>13?69:78','x.length>18?64:x.length>13?70:78').replace('y.length>15?93:113','y.length>20?82:y.length>15?91:106').replace('../One-More-Can.srt','../One-More-Can-Instrumental.srt')
replace('${hosts}<audio','</div><script>window.__timelines=', '''${hosts}<audio id="music" class="clip" data-track-index="2" data-duration="60" data-start="0" src="assets/instrumental.wav"></audio>
''')
s=s.replace("fs.writeFileSync('../One-More-Can-Instrumental.srt'", """fs.writeFileSync('beats.json',JSON.stringify(beats.map(([n,d],i)=>[n,d,caps[i].map(([t,a,b])=>[a,b].filter(Boolean).join(' ')).join(' ')]),null,2))
fs.writeFileSync('../One-More-Can-Instrumental.srt'""")
Path('build.cjs').write_text(s)
