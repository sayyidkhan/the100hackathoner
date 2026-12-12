// Paint at model scale, so the patterns follow the objects when the camera orbits.
export function canvasMap(T, width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  paint(ctx, width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// Seeded for stable wear marks and crumbs when returning to the exhibit.
function speckle(ctx, width, height, count, radius) {
  let seed = 87;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random() < .5 ? '#401a0b2b' : '#fff1be33';
    ctx.beginPath();
    ctx.arc(random()*width, random()*height, random()*radius, 0, 2*Math.PI);
    ctx.fill();
  }
}

export function marble(ctx, width, height) {
  const cell = height / 4;
  ctx.fillStyle = '#90765a';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i*cell, y = j*cell;
      ctx.fillStyle = (i+j)%2 ? '#ffefca' : '#ecd4ad';
      ctx.fillRect(x+1,y+1,cell-2,cell-2);
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(x+2,y+2,cell-4,2);
      ctx.fillStyle = '#245f51';
      ctx.beginPath();
      ctx.moveTo(x-17,y); ctx.lineTo(x,y-17);
      ctx.lineTo(x+17,y); ctx.lineTo(x,y+17);
      ctx.fill();
    }
  }
  speckle(ctx,width,height,9000,1.4);
}

export function timber(ctx, width, height) {
  ctx.fillStyle = '#965536';
  ctx.fillRect(0,0,width,height);
  for (let i=0; i<90; i++) {
    const y = i*height/90;
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.bezierCurveTo(width*.42,y+14*Math.sin(i*.2),width*.64,y-9,width,y);
    ctx.lineWidth = 1 + Math.sin(i*.7)*.65;
    ctx.strokeStyle = i%3 ? '#562b1840' : '#ffd08b38';
    ctx.stroke();
  }
}

export function floralTile(ctx, size) {
  ctx.fillStyle = '#14483e';
  ctx.fillRect(0,0,size,size);
  ctx.strokeStyle = '#f2bb68';
  ctx.lineWidth = 5;
  ctx.strokeRect(8,8,size-16,size-16);
  ctx.translate(size/2,size/2);
  for(let i=0;i<8;i++) {
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = i%2 ? '#ffdb97' : '#8ec2a3';
    ctx.beginPath();
    ctx.moveTo(0,0); ctx.quadraticCurveTo(-51,52,0,i%2?93:128);
    ctx.quadraticCurveTo(51,52,0,0); ctx.fill();
  }
  ctx.fillStyle='#d04b31';
  ctx.beginPath(); ctx.arc(0,0,26,0,2*Math.PI); ctx.fill();ctx.stroke();
}

export function toastFace(ctx,w,h) {
  const g=ctx.createRadialGradient(w*.48,h*.55,8,w*.5,h*.5,w*.56);
  g.addColorStop(0,'#edac55');
  g.addColorStop(.68,'#ffda85');
  g.addColorStop(.92,'#c77633');
  g.addColorStop(1,'#934016');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#8e390958';
  for (let x=-50;x<w;x+=58) ctx.fillRect(x,0,12,h);
  speckle(ctx,w,h,3800,3);
}

export function bottlePrint(ctx,w,h) {
  ctx.fillStyle='#047679';
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#fdf3cf';
  ctx.fillRect(0,9,w,h-18);
  ctx.fillStyle='#dd3726';
  ctx.fillRect(0,h-32,w,14);
  ctx.fillStyle='#124e51';
  ctx.font='italic 900 100px Arial';
  ctx.textAlign='center';
  for (const x of [w/4, w*.75]) ctx.fillText('FLIP',x,108);
  for(let i=0;i<20;i++)ctx.fillRect(w/2-42+i*4,37,1+i%3,62);
}

export function landingPad(ctx,w) {
  ctx.translate(w/2,w/2);
  for (const [r,color] of [[254,'#994921'],[241,'#ffcb67'],[219,'#16665a'],[167,'#f9deb0'],[157,'#d3482b'],[114,'#ffc864']]) {
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();
  }
  ctx.fillStyle='#ffdf91';
  for(let i=0;i<24;i++) {
    ctx.rotate(Math.PI/12);
    ctx.fillRect(-5,180,10,24);
  }
}

// Darken recesses behind the louvres and leave a worn strip along each lip.
export function shutter(ctx,w,h) {
  const light=ctx.createLinearGradient(0,0,0,h);
  light.addColorStop(0,'#377364');
  light.addColorStop(.19,'#77b297');
  light.addColorStop(.9,'#95c6a1');
  light.addColorStop(1,'#cfdbac');
  ctx.fillStyle=light;
  ctx.fillRect(0,0,w,h);
  for (let i=0;i<64;i++) {
    const y=i*h/64;
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.bezierCurveTo(w*.25,y+5,w*.46,y+6*Math.sin(i*.43),w,y);
    ctx.strokeStyle=i%2?'#32514025':'#ffdd8424';
    ctx.stroke();
  }
  const ends=ctx.createLinearGradient(0,0,w,0);
  for (const [x,a] of [[0,.64],[.14,0],[.41,0],[.5,.39],[.59,0],[.9,0],[1,.62]]) {
    ends.addColorStop(x,'rgba(6,24,26,'+a+')');
  }
  ctx.fillStyle=ends;
  ctx.fillRect(0,0,w,h);
}

export function polo(ctx,w,h) {
  const fold=ctx.createLinearGradient(0,0,0,h);
  fold.addColorStop(0,'#bda293');fold.addColorStop(.12,'#fffbee');
  fold.addColorStop(.45,'#fffdfa');fold.addColorStop(1,'#ac9080');
  ctx.fillStyle=fold;
  ctx.fillRect(0,0,w,h);
  for(let i=0;i<128;i++) {
    ctx.fillStyle='#4b1c1112';ctx.fillRect(4*i,0,1,h);
    ctx.fillStyle='#fffdec24';ctx.fillRect(0,i*4,w,1);
  }
  for(let i=0;i<8;i++){
    ctx.beginPath();
    ctx.moveTo(i*64,90);ctx.quadraticCurveTo(i*64+16,309,i*64,450);
    ctx.lineWidth=6;
    ctx.strokeStyle='#68341c0d';ctx.stroke();
  }
}

export function crest(ctx,w,h) {
  ctx.translate(w/2,h/2);
  for(const [r,color] of [[126,'#f8d683'],[112,'#8b3427'],[98,'#fff3c9'],[92,'#963928']]) {
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();
  }
  ctx.fillStyle='#fff8cf';ctx.font='bold 114px Georgia';
  ctx.textAlign='center';ctx.fillText('87',0,40);
}

export function paper(ctx,w,h) {
  const tint=ctx.createLinearGradient(0,0,w,h);
  tint.addColorStop(0,'#dbbd8b');tint.addColorStop(.24,'#fff1d0');
  tint.addColorStop(.79,'#ffefd1');tint.addColorStop(1,'#e9c894');
  ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
  speckle(ctx,w,h,18000,1.2);
}
