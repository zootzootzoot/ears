const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
function draw(el,data,color,pos=-1){
 const w=el.width=Math.round(el.clientWidth*2), h=el.height=el.clientHeight*2,ctx=el.getContext('2d')
 const n=Math.min(data.length,Math.floor(w/3))
 for(let i=0;i<n;i++){
  const a=Math.max(1,Math.max(...data.slice(Math.floor(i*data.length/n),Math.floor((i+1)*data.length/n)))*h*.0049)
  ctx.fillStyle=i/n<pos?'#ffdbb7':color
  ctx.fillRect(Math.floor(i*w/n),h/2-a,Math.max(1,Math.floor(w/n)-1),2*a)
 }
 if(pos>=0){ctx.fillStyle='white';ctx.fillRect(pos*w,0,3,h)}
}
if($('.deck')){
 const tracks=['compare','compare-1'].map(f=>new Audio('assets/demo/'+f+'.mp3'))
 let side=0,on=false,frame
 const seek=$('.wave input'),volume=$('.dial input')
 function gains(){
  tracks.forEach((a,i)=>a.volume=side===i?volume.value/100:0)
  $('.dial i').style.transform='rotate('+((volume.value-50)*2.7)+'deg)'
 }
 volume.oninput=gains;gains()
 function paint(){
  const t=tracks[0].currentTime
  draw($('.wave canvas'),peaks[side],'#ff773d',t/16)
  seek.value=t
  $('#time').textContent='00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:16'
  all('.meter i').forEach((m,i)=>m.style.setProperty('--level',on?(levels[side][i][Math.floor(t*40)]||0)+'%':''))
 }
 function loop(){
  if(tracks[0].currentTime>=16){stop(true);return}
  paint();frame=requestAnimationFrame(loop)
 }
 function state(v){
  on=v
  all('.play').forEach(b=>b.classList.toggle('on',v))
  $('.play span').textContent=v?'Pause demo':'Play demo'
  $('.controls .play').setAttribute('aria-label',v?'Pause example':'Play example')
 }
 function stop(reset){
  cancelAnimationFrame(frame);state(false)
  tracks.forEach(a=>{a.pause();if(reset)a.currentTime=0});paint()
 }
 tracks[0].onended=()=>stop(true)
 all('.play').forEach(b=>b.onclick=()=>{
  if(on)return stop(false)
  if(tracks[0].currentTime>=16)stop(true)
  state(true)
  Promise.all(tracks.map(a=>a.play())).then(()=>{
   if(!on)return
   tracks[1].currentTime=tracks[0].currentTime
   cancelAnimationFrame(frame);loop()
  }).catch(e=>{if(e.name!=='AbortError'){stop(true);$('#caption').textContent='Audio unavailable. Check the local demo files.'}})
 })
 seek.oninput=()=>{tracks.forEach(a=>a.currentTime=+seek.value);paint()}
 all('.switch button').forEach((b,i)=>b.onclick=()=>{
  side=i;gains();paint()
  all('.switch button').forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
  $('#name').textContent='● MASTER   /   '+(side?'REVISED':'ROUGH')+' MIX'
 })
 addEventListener('resize',paint);paint()
}
let stage=0
function lanes(){
 all('.lane').forEach((row,i)=>{
 const a=row.querySelector('canvas')
 const data=Array.from({length:480},(_,k)=>{
  const x=k/480, env=[Math.pow(Math.abs(Math.sin(x*21+Math.sin(x*44))),.65)*(x%.5>.41?.05:1),.92,1-x*4%1,Math.exp(-5*(x*16%1))][i]
  return (12+84*env)*(.35+.65*Math.abs(Math.sin(k*k+8*i)))*(i===1&&stage&&x>.24&&x<.78?.65:1)
 })
 draw(a,data,getComputedStyle(row).color)
 })
}
lanes();addEventListener('resize',lanes)
if($('#copy')){
const scenes=[
 ['Find the lost words','The engineer would compare the vocal and guitars against the full chorus. In this example, consonants disappear when the wide guitars come in. The verse still works.','Original','Original',37],
 ['Make the first pass','It would lift the chorus vocal 2 dB and carve a small dip near 3 kHz in the guitars. Then it would play the edited chorus back through Ears.','+2 dB','EQ dip',54],
 ['Hear what went too far','Now the words cut through, but the held notes jump out and the guitars sound thin. It would undo the broad lift, ride just the quiet syllables and duck the guitars only under the voice.','Rides','Dynamic EQ',72],
 ['Give the musician the call','The engineer would replay the original and both passes at matched loudness. Choose the forward vocal, keep the subtler rides, or ask for another pass. The final mix is yours.','Pass 2','Pass 2',88]]
function show(i){
 stage=i
 const [title,text,vox,gtr,pos]=scenes[i]
 $('.tracks').style.setProperty('--pos',pos+'%')
 all('em')[0].textContent=vox;all('em')[1].textContent=gtr
 all('.tabs:not(.choices) button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#copy').innerHTML='<h3>'+title+'</h3><p>'+text+'</p>'
 if(i===3){
 const choices=document.createElement('div')
 choices.className='tabs choices'
 $('#copy').append(choices)
 const result=document.createElement('p')
 $('#copy').append(result)
 ;['Original','Forward','Subtle'].forEach((label,j)=>{
  const b=document.createElement('button')
  choices.append(b)
  b.textContent=label
  b.onclick=()=>{
   all('.choices button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
   all('em')[0].textContent=scenes[j][2]
   all('em')[1].textContent=scenes[j][3]
   stage=j
   lanes()
   stage=3
   result.textContent=['Keep the original balance and leave the session alone.','Keep the vocal lift and the guitar EQ dip for the whole chorus.','Keep the syllable rides and let the guitars fill the gaps.'][j]
  }
 })
}
$('#next').textContent=['Make an edit →','Listen back →','Compare passes →','Restart example ↺'][i]
 lanes()
}
all('.tabs:not(.choices) button').forEach((b,i)=>b.onclick=()=>show(i))
$('#next').onclick=()=>show((stage+1)%4);show(0)
}
