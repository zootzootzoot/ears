const $ = selector => document.querySelector(selector);
const menu = $('#menu'), nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});

const canvas = $('canvas'), ctx = canvas.getContext('2d');
const toggle = $('#toggle'), demo = $('#demo'), seek = $('#seek'), loop = $('#loop');
const takes = [...document.querySelectorAll('.takes button')];
const descriptions = [
  'Switch takes as the loop plays. Listen for the lift at bar five.',
  'Drums and bass drop out for bar four. The beat returns with the synth an octave higher.',
  'The groove stays intact. Higher chords pulse between kicks from bar five.'
];
const duration = 16;
let audio, buffers, voices = [], playing = false, looping = true;
let take = 0, offset = 0, start = 0, frame, pending = false;
const position = () => playing ? (audio.currentTime - start + duration) % duration : offset;
function draw() {
  const w = canvas.width, h = canvas.height, t = position();
  ctx.clearRect(0,0,w,h);
  const ratio = devicePixelRatio, x = t / duration * w;
  const count = Math.min(512,Math.max(48,Math.floor(w / (ratio * 4))));
  const step = w/count;
  for(let i=0;i<count;i++) {
    const first = Math.floor(i*512/count);
    const last = Math.floor((i+1)*512/count);
    let peak = 0;
    for(let j=first;j<last;j++) peak = Math.max(peak,peaks[take][j]);
    const height = Math.min(.96,.06 + Math.pow(peak/100,1.25)) * h;
    ctx.fillStyle = i*step<x ? '#ff692e' : '#e5dfd2';
    ctx.fillRect(i*step,(h-height)/2,step*.59,height);
  }
  ctx.fillStyle = '#ff692e';
  ctx.fillRect(x,0,2*ratio,h);
  $('#bar').textContent = 'Bar '+(Math.floor(t/2)+1);
  $('.time span').textContent = '0:'+String(Math.floor(t)).padStart(2,'0');
  seek.value = t;
  seek.setAttribute('aria-valuetext', t.toFixed(1)+' seconds, bar '+(Math.floor(t/2)+1));
}
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
  draw();
}).observe(canvas);

function paintState() {
  for(const control of [toggle,demo]) control.querySelector('use').setAttribute('href',playing?'#pause':'#play');
  toggle.setAttribute('aria-label',playing?'Pause':'Play');
  $('#demo span').textContent = playing?'Pause session':'Hear the session';
  draw();
}
function stop(at=position()) {
  cancelAnimationFrame(frame);
  offset = at;
  playing = false;
  for(const {source} of voices) { source.onended = null; source.stop(); source.disconnect(); }
  voices = [];
  paintState();
}
function tick(){
  draw();
  frame = requestAnimationFrame(tick);
}
function run(at) {
  if(playing) stop(at);
  const when = audio.currentTime;
  start = when - at;
  // Share the audio clock and fade between takes without moving the playhead.
  voices = buffers.map((buffer,i) => {
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buffer;
    source.loop = looping;
    source.loopEnd = duration;
    gain.gain.value = i === take ? .85 : 0;
    source.connect(gain).connect(audio.destination);
    source.start(when,at);
    if(i === 0) source.onended = () => stop(0);
    return {source,gain};
  });
  playing = true;
  paintState();
  tick();
}
async function play(at) {
  if(pending) return;
  pending = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    buffers ??= await Promise.all(['fixed','a','b'].map(async file => {
      const response = await fetch('assets/'+file+'.mp3');
      return audio.decodeAudioData(await response.arrayBuffer());
    }));
    run(at ?? offset);
  } catch {
    $('#detail').textContent = 'Couldn’t load the session. Check your connection and press play again.';
  } finally { pending = false; }
}
function select(i) {
  take = i;
  takes.forEach((button,index) => button.setAttribute('aria-pressed', index === i));
  voices.forEach(({gain},index) => gain.gain.setTargetAtTime(index === i ? .85 : 0,audio.currentTime,.006));
  $('#detail').textContent = descriptions[i];
  draw();
}
function reveal(){
  $('#session').scrollIntoView({block:'start'});
}
takes.forEach((button,i) => button.onclick = () => select(i));
toggle.onclick = () => playing ? stop() : play();
demo.onclick = () => {
  if (playing) return stop();
  reveal();
  play();
};
document.querySelectorAll('[data-cue]').forEach(button => button.onclick = () => {
  select(Number(button.dataset.cue));
  reveal();
  play(5);
});
seek.oninput = () => {
  offset = Number(seek.value);
  if(playing) run(offset);
  else draw();
};
loop.onclick = () => {
  looping = !looping;
  loop.setAttribute('aria-pressed',looping);
  voices.forEach(({source}) => source.loop = looping);
};
