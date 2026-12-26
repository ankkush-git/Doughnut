const palettes=[
 ['#fff8df','#a41436','#e86480','#fff'],
 ['#ffeabc','#97421b','#c98142','#fff4ce'],
 ['#ffbd16','#fffde1','#f7de64','#fff'],
 ['#ffe3fe','#8d4db8','#341033','#cf9fea'],
 ['#fff6d3','#191418','#e1b365','#fff']
]
export function wave(canvas:HTMLCanvasElement,color:string,duration:number,swap:()=>void,done:()=>void){
 const ctx=canvas.getContext('2d')!
 const pixelRatio=Math.min(devicePixelRatio,1.5)
 const w=canvas.width=Math.round(canvas.clientWidth*pixelRatio)
 const h=canvas.height=Math.round(canvas.clientHeight*pixelRatio)
 let frame=0, changed=false
 const start=performance.now()
 const root=canvas.parentElement!
 const light=ctx.createLinearGradient(0,0,w*.83,h)
 light.addColorStop(0,'#ffffff36')
 light.addColorStop(.45,'#21051c10')
 light.addColorStop(1,'#39002435')
 const smooth=(x:number)=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)}
 function draw(now:number){
  const t=Math.max(0,(now-start)/duration)
  if(t>=.45&&!changed){
   changed=true
   root.style.setProperty('--reveal','150ms')
   root.style.setProperty('--wash','550ms')
   swap()
  }
  ctx.clearRect(0,0,w,h)
  if(t>=1){done();return}
  const rise=smooth(t/.39),drain=smooth((t-.56)/.44)
  const level=h*(1.12-1.28*rise+1.28*drain)
  const edge=new Path2D()
  edge.moveTo(-2,h+2)
  const lip=new Path2D()
  for(let x=-2;x<=w+8;x+=8){
   const u=x/w-.5
   const y=t<.5
    ? .067*Math.cos(20*u)*Math.exp(-42*u*u)+.008*Math.sin(u*9+t*13)
    : .015*Math.sin(u*22+t*11)+.009*Math.sin(u*55-t*14)+.006*Math.sin(u*91+t*20)
   const top=level+h*y
   edge.lineTo(x,top)
   lip.lineTo(x,top)
  }
  edge.lineTo(w+8,h+2);edge.closePath()
  ctx.fillStyle=color;ctx.fill(edge)
  ctx.save();ctx.clip(edge)
  ctx.fillStyle=light;ctx.fillRect(0,0,w,h)
  if(t<.39||t>.56){
   ctx.lineJoin='round'
   for(const size of [.15,.09,.05,.025,.009]){
    ctx.strokeStyle='rgba(255,255,255,.085)'
    ctx.lineWidth=h*size
    ctx.stroke(lip)
   }
  }
  ctx.restore()
  frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
 return ()=>cancelAnimationFrame(frame)
}

export function shower(canvas:HTMLCanvasElement,el:HTMLDivElement,index:number){
 const ctx=canvas.getContext('2d')!,rand=Math.random
 const image=el.querySelector('img')!
 const mask=document.createElement('canvas')
 mask.width=mask.height=128
 const m=mask.getContext('2d',{willReadFrequently:true})!
 let alpha:Uint8ClampedArray|undefined
 function inside(x:number,y:number){
  if(!alpha&&image.naturalWidth){m.drawImage(image,0,0,128,128);alpha=m.getImageData(0,0,128,128).data}
  return x>0&&x<1&&y>0&&y<1&&(!alpha||alpha[(Math.floor(y*128)*128+Math.floor(x*128))*4+3]>160)
 }
 type Grain={x:number,y:number,dx:number,dy:number,angle:number,spin:number,land:number,color:string,hit:boolean}
 let grains:Grain[]=[],last=0,frame=0,startedAt=0,running=false,carry=0
 const holes:number[][]=[]
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let depth=0,velocity=0,tilt=0,angular=0
 function recoil(dt:number){
  if(reduce.matches)return false
  // Damped spring. Impacts at the outer edge transfer more torque.
  for(let n=0;n<4;n++){
   const step=dt/4
   velocity-=step*(255*depth+16*velocity)
   angular-=step*(200*tilt+15*angular)
   depth+=step*velocity;tilt+=step*angular
  }
  const moving=Math.abs(depth)+Math.abs(tilt)+Math.abs(velocity)+Math.abs(angular)>.015
  if(!moving){depth=velocity=tilt=angular=0}
  el.style.transform=moving?'translateY('+depth+'%) rotate('+tilt+'deg) scale('+(1+depth*.003)+','+(1-depth*.005)+')':''
  return moving
 }
 function tick(now:number){
  const dt=Math.max(0,Math.min(.035,(now-last)/1000));last=now
  const b=el.getBoundingClientRect(),c=canvas.getBoundingClientRect(),s=b.width
  const scale=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(c.width*scale)||canvas.height!==Math.round(c.height*scale)){
   canvas.width=Math.round(c.width*scale);canvas.height=Math.round(c.height*scale)
  }
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,c.width,c.height)
  const t=(now-startedAt)/1000
  const phase=t%4.6
  if(running && !reduce.matches && phase<3.35){
   // Sweep across the glazed ring, leaving a short pause between passes.
   const angle=phase*2.35+index*1.2
   const ax=(b.left-c.left+s*(.5+.32*Math.cos(angle)))/c.width
   const ay=(b.top-c.top+b.height*(.38+.21*Math.sin(angle)))/c.height
   carry+=dt*(104+32*Math.cos(phase*5))
   while(carry>=1){
    carry--
    grains.push({x:ax+(rand()+rand()-1)*.15*s/c.width,y:-.04,dx:(rand()-.5)*.08,dy:.38+rand()*.48,
     angle:rand()*6,spin:rand()*16-8,land:ay+(rand()+rand()-1)*.2*b.height/c.height,color:palettes[index][Math.floor(rand()*4)],hit:false})
   }
  }
  grains=grains.filter(p=>{
   p.dy+=dt*4.6;p.x+=p.dx*dt;p.y+=p.dy*dt;p.angle+=dt*p.spin
   const x=p.x*c.width,y=p.y*c.height,u=(x+c.left-b.left)/s,v=(y+c.top-b.top)/b.height
   if(!p.hit&&p.y>=p.land){
    p.hit=true
    if(inside(u,v)&&!holes.some(([a,z])=>Math.hypot(u-a,v-z)<.15)){
     velocity=Math.min(34,velocity+3.6)
     angular=Math.max(-30,Math.min(30,angular+(u-.5)*11))
     const r=Math.hypot(u-.5,(v-.418)*1.15)
     if(r<.474&&r>.113&&v<.69+.045*Math.sin(u*31)&&rand()>.08){
      const piece=document.createElement('i')
      piece.style.cssText='left:'+u*100+'%;top:'+v*100+'%;background:'+p.color+';rotate:'+p.angle+'rad'
      if(index===4)piece.style.height='2%'
      el.append(piece);if(el.childElementCount>480)el.children[1].remove()
      return false
     }
     p.dx=(u<.5?-1:1)*(.16+rand()*.28);p.dy=-.35-rand()*.68;p.spin*=2
    }
   }
   ctx.save();ctx.translate(x,y);ctx.rotate(p.angle)
   const l=s*(index===4?.019:.034),a=s*.005
   ctx.beginPath();ctx.roundRect(-a,-l/2,2*a,l,a);ctx.fillStyle=p.color;ctx.fill()
   ctx.fillStyle='#ffffff77';ctx.fillRect(-a*.7,-l*.36,a*.5,l*.72);ctx.restore()
   return p.y<1.04
  })
  const moving=recoil(dt)
  frame=moving||grains.length||(running&&!reduce.matches)?requestAnimationFrame(tick):0
 }
 function start(){
  if(running||reduce.matches)return
  running=true
  startedAt=last=performance.now()
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function bite(x:number,y:number){
  const b=el.getBoundingClientRect(),u=(x-b.left)/b.width,v=(y-b.top)/b.height
  holes.push([u,v])
  const masks=holes.flatMap(([a,z])=>[-1,0,1].map(j=>'radial-gradient(circle at '+(a*100+j*7)+'% '+(z*100+Math.abs(j)*3)+'%, transparent 8%, black 8.5%)'))
  el.style.maskImage=masks.join(',');el.style.maskComposite='intersect'
  el.animate([{scale:1},{scale:.95},{scale:1}],{duration:210})
  const c=canvas.getBoundingClientRect()
  for(let n=0;n<36;n++)grains.push({x:(x-c.left)/c.width,y:(y-c.top)/c.height,dx:rand()*.6-.3,dy:-rand()*1.2,spin:rand()*20,angle:n,land:0,color:n%2?'#ce853e':'#ffde9d',hit:true})
  if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
 }
 return {start,bite,stop(){running=false},dispose(){cancelAnimationFrame(frame);ctx.clearRect(0,0,canvas.width,canvas.height)}}
}
