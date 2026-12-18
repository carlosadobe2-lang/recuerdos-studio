const $=s=>document.querySelector(s);let clips=[],selected=-1,music=null,musicUrl=null,playing=false,timer=null,playIndex=0,dragIndex=-1,playbackRaf=0,playbackStart=0;
const canvas=$("#preview"),ctx=canvas.getContext("2d");const fmt=s=>{let m=Math.floor(s/60),r=Math.floor(s%60);return `${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`};
function dims(){let a=$("#aspect").value;return a==="9:16"?[540,960]:a==="1:1"?[720,720]:[960,540]}
function setCanvas(){let [w,h]=dims();canvas.width=w;canvas.height=h;$("#stage").style.aspectRatio=`${w}/${h}`;let out=$("#aspect").value==="9:16"?"1080 × 1920":$("#aspect").value==="1:1"?"1080 × 1080":"1920 × 1080";$("#previewMeta").textContent=`${$("#aspect").value} · ${out}`;if(clips.length)drawClip(Math.max(0,selected));}
function addFiles(list){[...list].filter(f=>f.type.startsWith("image/")).forEach(f=>{let url=URL.createObjectURL(f),img=new Image();img.onload=()=>{clips.push({file:f,url,img,name:f.name,duration:4,transition:"fade",transitionDuration:1.0,fit:"cover"});render();if(clips.length===1)select(0)};img.src=url;});}
function render(){let n=clips.length;$("#assetCount").textContent=`${n} foto${n===1?"":"s"}`;$("#assetList").innerHTML=clips.map(c=>`<div class="asset"><img src="${c.url}"><span>${esc(c.name)}</span></div>`).join("");$("#timeline").innerHTML=n?clips.map((c,i)=>`<div class="clip ${i===selected?"selected":""}" draggable="true" data-i="${i}"><img src="${c.url}"><span class="clipdur">${c.duration}s</span><div class="clipname">${esc(c.name)}</div></div>`).join(""):'<div class="timelineempty">Tus fotografías aparecerán aquí</div>';document.querySelectorAll(".clip").forEach(el=>{el.addEventListener("click",()=>select(+el.dataset.i));el.addEventListener("dragstart",()=>dragIndex=+el.dataset.i);el.addEventListener("dragover",e=>e.preventDefault());el.addEventListener("drop",e=>{e.preventDefault();let to=+el.dataset.i;if(dragIndex<0||dragIndex===to)return;let c=clips.splice(dragIndex,1)[0];clips.splice(to,0,c);selected=to;render();select(to)});});$("#empty").style.display=n?"none":"flex";$("#timelineHint").textContent=n?`${n} fotografías · ${fmt(totalDuration())} de duración`:"Arrastrá las fotos para cambiar el orden";if(selected>=0)settings();}
function esc(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function totalDuration(){return clips.reduce((a,c)=>a+c.duration,0)}
function select(i){if(!clips.length)return;selected=Math.max(0,Math.min(i,clips.length-1));render();drawClip(selected);$("#timecode").textContent=`${fmt(clips.slice(0,selected).reduce((a,c)=>a+c.duration,0))} / ${fmt(totalDuration())}`}
function drawClip(i){if(!clips[i])return;let c=clips[i],[w,h]=dims();ctx.fillStyle="#08090b";ctx.fillRect(0,0,w,h);let im=c.img,scale=c.fit==="contain"?Math.min(w/im.width,h/im.height):Math.max(w/im.width,h/im.height);let dw=im.width*scale,dh=im.height*scale;ctx.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);}
function drawTimelineFrame(target,time,w,h,bgColor="#08090b"){
 if(!clips.length)return -1;
 const bounds=[];let cursor=0;
 clips.forEach(c=>{bounds.push({start:cursor,end:cursor+c.duration,clip:c});cursor+=c.duration});
 time=Math.max(0,Math.min(time,Math.max(0,cursor-.001)));
 let idx=bounds.findIndex(b=>time>=b.start&&time<b.end);if(idx<0)idx=clips.length-1;
 const current=bounds[idx],clip=current.clip;
 const photo=(item,x=0,y=0,cw=w,ch=h)=>{const im=item.img;const scale=item.fit==="contain"?Math.min(cw/im.width,ch/im.height):Math.max(cw/im.width,ch/im.height);const dw=im.width*scale,dh=im.height*scale;target.drawImage(im,x+(cw-dw)/2,y+(ch-dh)/2,dw,dh)};
 target.save();target.setTransform(1,0,0,1,0,0);target.globalAlpha=1;target.fillStyle=bgColor;target.fillRect(0,0,w,h);photo(clip);
 if(idx<clips.length-1&&clip.transition!=="none"){
  const td=Math.min(Number(clip.transitionDuration)||1,clip.duration),remaining=current.end-time,p=Math.max(0,Math.min(1,1-remaining/td));
  if(p>0){const next=clips[idx+1],tr=clip.transition;target.save();
   if(tr==="fade"){target.globalAlpha=p;photo(next)}
   else if(tr.startsWith("wipe-")){target.beginPath();if(tr==="wipe-left")target.rect(0,0,w*p,h);else if(tr==="wipe-right")target.rect(w*(1-p),0,w*p,h);else if(tr==="wipe-up")target.rect(0,0,w,h*p);else if(tr==="wipe-down")target.rect(0,h*(1-p),w,h*p);target.clip();photo(next)}
   else if(tr.startsWith("slide-")){const dx=tr==="slide-left"?-w*p:tr==="slide-right"?w*p:0,dy=tr==="slide-up"?-h*p:tr==="slide-down"?h*p:0;target.fillStyle=bgColor;target.fillRect(0,0,w,h);photo(clip,dx,dy);const nx=tr==="slide-left"?w*(1-p):tr==="slide-right"?-w*(1-p):0,ny=tr==="slide-up"?h*(1-p):tr==="slide-down"?-h*(1-p):0;photo(next,nx,ny)}
   else if(tr==="zoom"){target.globalAlpha=p;const z=.72+.28*p;target.translate(w/2,h/2);target.scale(z,z);photo(next,-w/2,-h/2)}
   else if(tr==="circle"){target.beginPath();target.arc(w/2,h/2,Math.hypot(w,h)*p/2,0,Math.PI*2);target.clip();photo(next)}
   target.restore();
  }
 }
 target.restore();return idx;
}
function settings(){let c=clips[selected];if(!c)return;$("#clipSettings").innerHTML=`<label class="field">Duración (segundos)<input id="clipDuration" type="number" min="1" max="30" step=".5" value="${c.duration}"></label><button id="copyDurationAll" class="ghost small applyall">↳ Copiar duración a todas</button><label class="field">Transición hacia la siguiente<select id="clipTransition"><option value="fade">Fundido cruzado</option><option value="wipe-left">Barrido desde izquierda</option><option value="wipe-right">Barrido desde derecha</option><option value="wipe-up">Barrido desde arriba</option><option value="wipe-down">Barrido desde abajo</option><option value="slide-left">Deslizar a izquierda</option><option value="slide-right">Deslizar a derecha</option><option value="slide-up">Deslizar hacia arriba</option><option value="slide-down">Deslizar hacia abajo</option><option value="zoom">Zoom de entrada</option><option value="circle">Revelado circular</option><option value="none">Corte directo</option></select></label><button id="copyTransitionAll" class="ghost small applyall">↳ Copiar transición a todas</button><label class="field">Duración de transición<select id="transDuration"><option value=".5">0,5 segundos</option><option value="1">1 segundo</option><option value="1.5">1,5 segundos</option><option value="2">2 segundos</option></select></label><button id="copyTransDurationAll" class="ghost small applyall">↳ Copiar duración de transición a todas</button><label class="field">Ajuste de imagen<select id="clipFit"><option value="cover">Rellenar pantalla</option><option value="contain">Mostrar completa</option></select></label><button id="copyFitAll" class="ghost small applyall">↳ Copiar ajuste de imagen a todas</button><button id="copyAllSettings" class="primary full copyall">Copiar TODOS los ajustes a todas las fotos</button><button id="deleteClip" class="ghost small">Eliminar fotografía</button>`;$("#clipDuration").onchange=e=>{c.duration=Math.max(1,Math.min(30,+e.target.value||4));e.target.value=c.duration;render()};const copy=(prop,value)=>{clips.forEach(item=>item[prop]=value);render();select(selected);$("#timelineHint").textContent="Ajuste aplicado a todas las fotos"};$("#copyDurationAll").onclick=()=>copy("duration",c.duration);$("#clipTransition").value=c.transition;$("#clipTransition").onchange=e=>c.transition=e.target.value;$("#copyTransitionAll").onclick=()=>copy("transition",c.transition);$("#transDuration").value=String(c.transitionDuration);$("#transDuration").onchange=e=>c.transitionDuration=+e.target.value;$("#copyTransDurationAll").onclick=()=>copy("transitionDuration",c.transitionDuration);$("#clipFit").value=c.fit;$("#clipFit").onchange=e=>{c.fit=e.target.value;drawClip(selected)};$("#copyFitAll").onclick=()=>copy("fit",c.fit);$("#copyAllSettings").onclick=()=>{clips.forEach(item=>{item.duration=c.duration;item.transition=c.transition;item.transitionDuration=c.transitionDuration;item.fit=c.fit});render();select(selected);$("#timelineHint").textContent="Todos los ajustes copiados a todas las fotos"};$("#deleteClip").onclick=()=>{clips.splice(selected,1);selected=clips.length?Math.min(selected,clips.length-1):-1;render();if(selected>=0)select(selected);else{ctx.clearRect(0,0,canvas.width,canvas.height);$("#clipSettings").innerHTML='<p class="muted">Seleccioná una fotografía de la línea de tiempo para editarla.</p>'}}}
$("#photoInput").onchange=e=>addFiles(e.target.files);$("#addMore").onclick=()=>$("#photoInput").click();$("#dropzone").ondragover=e=>{e.preventDefault();e.currentTarget.style.borderColor="#d7b77a"};$("#dropzone").ondragleave=e=>e.currentTarget.style.borderColor="";$("#dropzone").ondrop=e=>{e.preventDefault();addFiles(e.dataTransfer.files);e.currentTarget.style.borderColor=""};
$("#aspect").onchange=setCanvas;$("#musicInput").onchange=e=>{music=e.target.files[0];if(music){if(musicUrl)URL.revokeObjectURL(musicUrl);musicUrl=URL.createObjectURL(music);$("#musicName").textContent=music.name}};
$("#volume").oninput=e=>$("#volumeOut").textContent=e.target.value+"%";
$("#shuffle").onclick=()=>{for(let i=clips.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[clips[i],clips[j]]=[clips[j],clips[i]]}selected=clips.length?0:-1;render();if(selected>=0)select(0)};
$("#auto").onclick=()=>{clips.forEach((c,i)=>{c.duration=4;c.transition=i%3===0?"fade":i%3===1?"zoom":"wipe-left";c.transitionDuration=1});render();if(selected>=0)select(selected)};
$("#prev").onclick=()=>select(selected-1);$("#next").onclick=()=>select(selected+1);
$("#play").onclick=()=>{if(playing){cancelAnimationFrame(playbackRaf);playing=false;$("#play").textContent="▶";return}if(!clips.length)return;playing=true;$("#play").textContent="Ⅱ";let offset=clips.slice(0,Math.max(0,selected)).reduce((sum,c)=>sum+c.duration,0);playbackStart=performance.now()-offset*1000;const tick=now=>{if(!playing)return;const elapsed=(now-playbackStart)/1000,total=totalDuration();if(elapsed>=total){drawTimelineFrame(ctx,total-.001,canvas.width,canvas.height);playing=false;$("#play").textContent="▶";$("#timecode").textContent=`${fmt(total)} / ${fmt(total)}`;return}const idx=drawTimelineFrame(ctx,elapsed,canvas.width,canvas.height);if(idx!==selected){selected=idx;document.querySelectorAll(".clip").forEach((el,i)=>el.classList.toggle("selected",i===idx))}$("#timecode").textContent=`${fmt(elapsed)} / ${fmt(total)}`;playbackRaf=requestAnimationFrame(tick)};playbackRaf=requestAnimationFrame(tick)};
$("#newProject").onclick=()=>{if(!confirm("¿Crear un proyecto nuevo? Se quitarán las fotos actuales."))return;clips=[];selected=-1;render();ctx.clearRect(0,0,canvas.width,canvas.height);$("#projectName").value="Mis mejores recuerdos"};
$("#exportTop").onclick=$("#exportSide").onclick=exportVideo;$("#exportPremiere").onclick=exportPremiereProject;$("#closeModal").onclick=()=>$("#modal").classList.add("hidden");

function xmlEsc(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}
async function exportPremiereProject(){
 if(!clips.length){alert("Primero agregá fotografías.");return}
 $("#modal").classList.remove("hidden");$("#downloadArea").innerHTML="";$("#exportStatus").textContent="Preparando proyecto para Premiere Pro…";setProgress(1);
 try{
  if(!window.JSZip){await new Promise((resolve,reject)=>{const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";sc.onload=resolve;sc.onerror=()=>reject(new Error("No se pudo cargar el generador ZIP. Revisá tu conexión."));document.head.appendChild(sc)})}
  const fps=Number($("#fps").value)||30,parts=$("#resolution").value.split("x").map(Number);let width=parts[0],height=parts[1];
  if($("#aspect").value==="9:16"&&width>height)[width,height]=[height,width];
  if($("#aspect").value==="16:9"&&width<height)[width,height]=[height,width];
  if($("#aspect").value==="1:1")width=height=Math.min(width,height);
  const zip=new JSZip(),media=zip.folder("Media"),used=new Set();
  const safeName=(name,i)=>{let base=(name||("foto_"+(i+1))).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]+/g,"_");if(!/\.[a-z0-9]{2,5}$/i.test(base))base+=".jpg";let out=base,n=2;while(used.has(out.toLowerCase())){const dot=base.lastIndexOf(".");out=base.slice(0,dot)+"_"+(n++)+base.slice(dot)}used.add(out.toLowerCase());return out};
  const frames=clips.map(c=>Math.max(1,Math.round(c.duration*fps))),totalFrames=frames.reduce((a,b)=>a+b,0);
  let cursor=0,clipXml="";
  for(let i=0;i<clips.length;i++){
   const c=clips[i],name=safeName(c.name,i),duration=frames[i],id="file"+(i+1);
   media.file(name,c.file);
   clipXml+='<clipitem id="clip'+(i+1)+'"><name>'+xmlEsc(name)+'</name><duration>'+duration+'</duration><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><start>'+cursor+'</start><end>'+(cursor+duration)+'</end><in>0</in><out>'+duration+'</out><enabled>TRUE</enabled><masterclipid>master'+(i+1)+'</masterclipid><file id="'+id+'"><name>'+xmlEsc(name)+'</name><pathurl>file://localhost/Media/'+encodeURIComponent(name)+'</pathurl><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><duration>'+duration+'</duration><media><video><samplecharacteristics><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><width>'+(c.img.naturalWidth||c.img.width)+'</width><height>'+(c.img.naturalHeight||c.img.height)+'</height><anamorphic>FALSE</anamorphic><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics></video></media></file><compositemode>normal</compositemode></clipitem>';
   if(i<clips.length-1&&c.transition==="fade"){
    const td=Math.min(Math.round((c.transitionDuration||1)*fps),Math.floor(duration/2),Math.floor(frames[i+1]/2));
    if(td>0)clipXml+='<transitionitem><start>'+(cursor+duration-td)+'</start><end>'+(cursor+duration+td)+'</end><alignment>center</alignment><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><effect><name>Cross Dissolve</name><effectid>Cross Dissolve</effectid><effectcategory>transition</effectcategory><effecttype>transition</effecttype><mediatype>video</mediatype></effect></transitionitem>';
   }
   cursor+=duration;setProgress(5+Math.round((i+1)/clips.length*45));
  }
  let audioXml="";
  if(music){
   const mn=safeName(music.name,clips.length);media.file(mn,music);
   const gain=20*Math.log10(Math.max(.0001,Number($("#volume").value)/100));
   audioXml='<track><enabled>TRUE</enabled><locked>FALSE</locked><clipitem id="audio1"><name>'+xmlEsc(mn)+'</name><duration>'+totalFrames+'</duration><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><start>0</start><end>'+totalFrames+'</end><in>0</in><out>'+totalFrames+'</out><file id="audiofile1"><name>'+xmlEsc(mn)+'</name><pathurl>file://localhost/Media/'+encodeURIComponent(mn)+'</pathurl><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><duration>'+totalFrames+'</duration><media><audio><samplecharacteristics><depth>16</depth><samplerate>48000</samplerate></samplecharacteristics><channelcount>2</channelcount></audio></media></file><sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack><filter><effect><name>Audio Levels</name><effectid>audiolevels</effectid><effectcategory>audiolevels</effectcategory><effecttype>audio</effecttype><mediatype>audio</mediatype><parameter><parameterid>level</parameterid><value>'+gain+'</value></parameter></effect></filter></clipitem></track>';
  }
  const projectName=($("#projectName").value||"Recuerdos").trim();
  const xml='<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE xmeml><xmeml version="5"><sequence id="sequence-1"><name>'+xmlEsc(projectName)+'</name><duration>'+totalFrames+'</duration><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><in>0</in><out>'+totalFrames+'</out><timecode><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode><media><video><format><samplecharacteristics><rate><timebase>'+fps+'</timebase><ntsc>FALSE</ntsc></rate><width>'+width+'</width><height>'+height+'</height><anamorphic>FALSE</anamorphic><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics></format><track><enabled>TRUE</enabled><locked>FALSE</locked>'+clipXml+'</track></video><audio>'+audioXml+'<numOutputChannels>2</numOutputChannels></audio></media></sequence></xmeml>';
  zip.file("Premiere_Project.xml",xml);
  zip.file("LEEME.txt","PROYECTO PARA ADOBE PREMIERE PRO\n\n1. Extraé toda la carpeta ZIP en una ubicación fija.\n2. En Premiere: Archivo > Importar y seleccioná Premiere_Project.xml.\n3. Si solicita localizar archivos, elegí la carpeta Media y relocalizá el primero; luego debería encontrar los demás.\n4. Guardá como .prproj desde Archivo > Guardar como.\n5. Exportá desde Premiere usando Mercury Playback Engine GPU Acceleration (Metal en Mac compatible o CUDA en NVIDIA).\n\nSecuencia: "+width+"x"+height+" a "+fps+" fps. Incluye "+clips.length+" fotografías"+(music?" y música":"")+". XML FCP7 (xmeml), no un .prproj nativo. Los fundidos se traducen a Cross Dissolve; las demás transiciones visuales deben recrearse en Premiere.\n");
  setProgress(60);$("#exportStatus").textContent="Empaquetando medios y secuencia…";
  const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:3}},meta=>setProgress(60+Math.round(meta.percent*.38)));
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=(projectName.replace(/[^\w-]+/g,"_")||"Recuerdos")+"_Premiere.zip";link.className="download";link.textContent="Descargar proyecto para Premiere (.ZIP)";$("#downloadArea").append(link);
  setProgress(100);$("#exportStatus").textContent="¡Proyecto para Premiere preparado!";$("#progressText").textContent=(blob.size/1024/1024).toFixed(1)+" MB · XML + "+clips.length+" fotos"+(music?" + música":"");
 }catch(err){console.error(err);$("#exportStatus").textContent="No se pudo preparar el proyecto.";$("#downloadArea").innerHTML='<p class="tiny">'+xmlEsc(err.message||String(err))+'</p>'}
}

async function exportVideo(){
 if(!clips.length){alert("Primero agregá fotografías.");return}
 $("#modal").classList.remove("hidden");$("#downloadArea").innerHTML="";$("#exportStatus").textContent="Preparando exportación nativa…";setProgress(1);
 let audio=null,stream=null,recorder=null,audioUrl=null;
 try{
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw new Error("Tu navegador no admite grabación de video. Actualizá Chrome o probá Edge.");
  const [ow0,oh0]=$("#resolution").value.split("x").map(Number);let ow=ow0,oh=oh0;
  if($("#aspect").value==="9:16"&&ow>oh)[ow,oh]=[oh,ow];
  if($("#aspect").value==="16:9"&&ow<oh)[ow,oh]=[oh,ow];
  if($("#aspect").value==="1:1")ow=oh=Math.min(ow,oh);
  const fps=+$("#fps").value,total=totalDuration(),bgMode=$("#backgroundMode").value;
  if(bgMode==="transparent")throw new Error("El navegador no garantiza exportación con transparencia. Elegí verde, azul o magenta chroma.");
  const bgColor=({black:"#08090b",green:"#00ff00",blue:"#0000ff",magenta:"#ff00ff"})[bgMode]||"#08090b";
  const outCanvas=document.createElement("canvas");outCanvas.width=ow;outCanvas.height=oh;const outCtx=outCanvas.getContext("2d");
  stream=outCanvas.captureStream(fps);
  if(music){audio=new Audio();audioUrl=URL.createObjectURL(music);audio.src=audioUrl;audio.volume=+$("#volume").value/100;audio.preload="auto";const audioStream=audio.captureStream?audio.captureStream():audio.mozCaptureStream?.();if(audioStream)audioStream.getAudioTracks().forEach(track=>stream.addTrack(track))}
  const mimeTypes=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
  const mimeType=mimeTypes.find(type=>MediaRecorder.isTypeSupported(type));if(!mimeType)throw new Error("Este navegador no ofrece un formato WebM compatible.");
  const chunks=[];recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:Math.max(2500000,parseInt($("#bitrate").value,10)*1000000||8000000)});
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=e=>reject(e.error||new Error("Falló la grabación del navegador."))});
  $("#exportStatus").textContent="Grabando video y transiciones…";setProgress(2);recorder.start(1000);
  const started=performance.now();if(audio){audio.currentTime=0;await audio.play()}
  await new Promise((resolve,reject)=>{const tick=now=>{if(recorder.state!=="recording"){reject(new Error("La grabación se interrumpió."));return}const elapsed=Math.min(total,(now-started)/1000);drawTimelineFrame(outCtx,elapsed,ow,oh,bgColor);setProgress(2+Math.round(elapsed/total*93));$("#exportStatus").textContent="Renderizando "+fmt(elapsed)+" de "+fmt(total)+"…";if(elapsed>=total){resolve();return}requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  if(audio){audio.pause();audio.currentTime=0}recorder.stop();await stopped;
  const blob=new Blob(chunks,{type:mimeType});if(!blob.size)throw new Error("El navegador generó un archivo vacío. Probá con menos resolución.");
  const outName=((($("#projectName").value||"recuerdos").trim().replace(/[^\w\-]+/g,"_"))||"recuerdos");
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=outName+".webm";link.className="download";link.textContent="Descargar video WebM";$("#downloadArea").append(link);
  setProgress(100);$("#exportStatus").textContent="¡Tu video está listo!";$("#progressText").textContent=(blob.size/1024/1024).toFixed(1)+" MB · WebM "+(mimeType.includes("vp9")?"VP9":"VP8")+(music?" · con audio":"");
 }catch(err){console.error(err);if(recorder&&recorder.state==="recording")recorder.stop();if(audio)audio.pause();$("#exportStatus").textContent="No se pudo completar la exportación.";$("#downloadArea").innerHTML=`<p class="tiny">${esc(err.message||String(err))}</p><p class="tiny">Probá con Chrome actualizado y resolución 720p si el equipo tiene poca memoria.</p>`}
 finally{if(stream)stream.getTracks().forEach(track=>track.stop());if(audioUrl)URL.revokeObjectURL(audioUrl)}
}
function setProgress(p){$("#progressFill").style.width=p+"%";$("#progressText").textContent=p+"%"}
setCanvas();