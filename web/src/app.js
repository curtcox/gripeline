import {createSampleChooser} from '../vendor/fragment-kit-v0.12.0/src/ai/index.js';
import {openLibrary,createLibraryPanel,showFailure,recordStep} from '../vendor/fragment-kit-v0.12.0/src/index.js';
import {mountClientAi,aiCallback} from './ai-client.js';
import {config,type,urlState} from './fragment-config.js';
if(aiCallback()) await new Promise(()=>{});
import './domain-migration.js';
import {mountPublishing} from './publishing.js';
import {checkApptronRuntime} from './apptron-runtime.js';
import {classifyEnvironments,nativeEnvironments} from './environments.js';
import {mountWorkspace} from './workspace.js';
import {renderDot} from './dot-render.js';
import {renderModl} from './modl-render.js';
import {shareLink,decode64,loadCID,unwrapDiagram} from './cid.js';
import {localCommand,download,apptronSnapshot,apptronLink} from './run-targets.js';
const $=id=>document.getElementById(id), source=$('source');
const [inventory,apptronPin]=await Promise.all(['portable-tools.json','apptron-runtime.json'].map(async path=>(await fetch(path)).json()));
let aiUI=null,aiCatalog=[];
let aiHold=new URL(location.href).searchParams.get('run')==='0';
$('language').value=new URL(location.href).searchParams.get('lang')??'';$('portable').checked=new URL(location.href).searchParams.get('portable')!=='0';
let targets={},compilerSource=null,apptronState={ready:false,reason:'Checking Apptron availability…'};
let workspace,publishing,libraryPanel=null,initialOpened=null,revision=0,loadRevision=0,timer,result=null,positions=Object.create(null),cid=null;
const worker=new Worker(new URL('./transpile.js',import.meta.url),{type:'module'});
const report=text=>{$('diagnostics').textContent=text;};
const failed=(error,doing)=>showFailure($('diagnostics'),error,{doing});
function invalidate() {result=null;revision++;$('run-dialog').close();$('bash').textContent='';for(const id of ['local','apptron','download-bash'])$(id).disabled=true;}
function check(){if(aiHold)return;invalidate();$('status').textContent='Checking…';worker.postMessage({id:revision,src:source.value,lang:$('language').value,portable:$('portable').checked});}
function edited(){publishing?.discardSnapshot();publishing?.cancelLoad();libraryPanel?.cancelLoad();libraryPanel?.changed();loadRevision++;cid=null;workspace?.saveDraft();invalidate();$('status').textContent='Waiting for edit…';clearTimeout(timer);if(!aiHold)timer=setTimeout(check,250);}
source.addEventListener('input',edited);$('language').onchange=edited;$('portable').onchange=edited;
worker.onerror=event=>{invalidate();$('status').textContent='Runtime unavailable';failed(Error(event.message||'The Python runtime could not start.'),'Starting Python');};
worker.onmessage=async({data})=>{
  if(data.type==='compiler'){compilerSource=data.source;return;}
  if(data.id!==revision)return;
  if(data.error){$('status').textContent='Runtime unavailable';failed(Error(data.error),'Checking');return;}
  result=data.result;recordStep('checked a diagram',{language:result.lang,problems:result.problems.length,warnings:result.warnings.length});$('bash').textContent=result.bash;
  $('status').textContent=result.problems.length?'Needs attention':`Checked · ${result.lang}`;
  report([...result.problems.map(p=>`${p.code}${p.line?' · line '+p.line:''}: ${p.message}`),...result.warnings].join('\n')||'Static checks passed. Review the bash before running.');
  refreshTargets();
  try{
    $('diagram-note').textContent=result.lang==='dot'?'Graphviz layout':'Drag nodes to arrange';
    const diagram=result.lang==='dot'?await renderDot(source.value,result.marks):renderModl(source.value,positions,result.marks,()=>workspace?.saveDraft());
    if(data.id===revision)$('diagram').replaceChildren(diagram);
  }catch(error){
    if(data.id!==revision)return;
    // Source with problems of its own may not draw; checked source that doesn't draw is a defect.
    if(result?.problems.length)$('diagram').textContent='Preview: '+error.message;else showFailure($('diagram'),error,{doing:'Drawing the diagram'});
  }
};
function refreshTargets(){if(!result)return;
  targets=classifyEnvironments(result,inventory,{apptronReady:apptronState.ready,apptronReason:apptronState.reason});
  $('download-bash').disabled=!result.bash;
  $('local').disabled=!result.bash||!nativeEnvironments.some(environment=>targets[environment].status!=='unsupported');
  $('apptron').disabled=targets.apptron.status!=='runs';$('apptron').title=targets.apptron.reason||(targets.apptron.missing.length?'Additional VM tools required: '+targets.apptron.missing.join(', '):apptronState.reason);
  $('badges').replaceChildren();
  for(const [environment,target] of Object.entries(targets)){
    const badge=document.createElement('span');
    badge.textContent=`${environment} · ${target.status==='needs'?'needs '+target.missing.join(', '):target.status==='unsupported'?'not supported':'runs'}`;
    badge.title=target.reason||inventory.assumptions;$('badges').append(badge);
  }
}
void checkApptronRuntime(apptronPin).then(state=>{apptronState=state;refreshTargets();});
$('share').onclick=async()=>{try{const url=shareLink(source.value,positions);history.replaceState(null,'',url);await navigator.clipboard.writeText(url);$('status').textContent='Share link copied';}catch(error){report(error.message);}};
$('download-source').onclick=()=>download(source.value,'pipeline.'+(result?.lang||$('language').value||'modl'));
$('download-bash').onclick=()=>{if(result?.bash)download(result.bash,'pipeline.sh');};
const platform=(navigator.userAgentData?.platform||navigator.platform||'').toLowerCase();
$('run-environment').value=platform.includes('win')?'windows':platform.includes('mac')?'macos':'linux';
function updateLocalTarget(){const target=targets[$('run-environment').value];$('copy').disabled=target?.status==='unsupported';$('run-target-note').textContent=target?.reason||(target?.missing.length?'Additional tools required: '+target.missing.join(', ')+'. ':'')+inventory.assumptions;}
$('run-environment').onchange=updateLocalTarget;
$('local').onclick=()=>{if(!result?.bash)return;$('review').textContent=result.bash;$('command').value=localCommand(source.value,positions,cid);updateLocalTarget();$('run-dialog').showModal();};
$('close').onclick=()=>$('run-dialog').close();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('command').value);$('copy').textContent='Copied';}catch(error){report(error.message);}};
// Capture the reviewed source and the exact compiler loaded by the worker.
$('apptron').onclick=async()=>{
  if(!result?.bash||!compilerSource||!apptronState.ready||targets.apptron.status!=='runs')return;
  const reviewed={src:source.value,lang:result.lang,cids:[...result.cids],compiler:compilerSource,pos:structuredClone(positions)};
  const popup=window.open('about:blank','_blank');if(!popup){report('Allow a new tab to open Apptron.');return;}popup.opener=null;
  let snapshot;recordStep('opened Apptron',{language:reviewed.lang});
  try{snapshot=await apptronSnapshot(reviewed.src,reviewed.lang,reviewed.compiler,reviewed.cids);popup.location=await apptronLink(snapshot,apptronPin.baseUrl);}
  catch(error){popup.close();failed(error,'Opening Apptron');if(snapshot){publishing.offerSnapshot(snapshot,reviewed);download(snapshot,'pipeline.txtar');report(error.message+' A snapshot was downloaded. On the canonical editor, More → Save Apptron snapshot offers a reviewed HashBin save and an Apptron CID link.');}}
};
async function loadHash(){
  aiUI?.cancel();aiHold=new URL(location.href).searchParams.get('run')==='0';
  publishing?.cancelLoad();publishing?.discardSnapshot();libraryPanel?.cancelLoad();
  const loading=++loadRevision;
  if(!location.hash||new URLSearchParams(location.hash.slice(1)).has('hashbin_publish'))return;
  if(location.hash.length>1500000)throw Error("Diagram link exceeds the size limit");
  const fragment=location.hash.slice(1);
  if(fragment===cid)return;
  const state=fragment.startsWith('h1=')?unwrapDiagram(new TextDecoder('utf-8',{fatal:true}).decode(decode64(fragment.slice(3).split('&')[0]))):unwrapDiagram(new TextDecoder('utf-8',{fatal:true}).decode(await loadCID(fragment)));
  if(loading!==loadRevision)return;
  if(new TextEncoder().encode(state.src).length>1048576)throw Error("Diagram exceeds the 1 MiB limit");
  workspace?.opened();recordStep('opened a diagram',{from:fragment.startsWith('h1=')?'link':'cid'});
  source.value=state.src;positions=state.pos;cid=fragment.startsWith('h1=')?null:fragment;
  const openedArgs=fragment.startsWith('h1=')?{kind:'link'}:{kind:'cid',source:fragment};
  if(libraryPanel)void libraryPanel.opened(state,openedArgs);else initialOpened={state,args:openedArgs};
}
window.addEventListener('hashchange',()=>{invalidate();loadHash().then(check).catch(error=>failed(error,'Opening the link'));});
try{await loadHash();check();}catch(error){invalidate();$('status').textContent='Link could not be loaded';failed(error,'Opening the link');}
try{
  const response=await fetch('gallery.json');if(!response.ok)throw Error('Gallery unavailable');const gallery=await response.json();
  aiCatalog=gallery.map((item,index)=>({id:String(index),title:item.name,document:{src:item.src,gripeline:{language:item.lang,portable:true,pos:{}}}}));
  for(const [index,item] of gallery.entries()) {const option=document.createElement('option');option.value=index;option.textContent=item.name;$('gallery').append(option);}
  $('gallery').onchange=()=>{aiUI?.cancel();const item=gallery[$('gallery').value];if(!item)return;recordStep('opened an example',{language:item.lang});source.value=item.src;$('language').value=item.lang;positions=Object.create(null);void libraryPanel?.opened({src:item.src},{record:false});edited();};
}catch{/* Gallery is optional during local source development. */}

workspace=mountWorkspace({feedback:config.feedback,getSnapshot:()=>({src:source.value,pos:positions}),onPreview:()=>{if(result)check();},onRestore:async value=>{aiUI?.cancel();publishing?.cancelLoad();publishing?.discardSnapshot();libraryPanel?.cancelLoad();loadRevision++;cid=null;source.value=value.src;positions=value.pos;$('language').value='';void libraryPanel?.opened(value,{record:false});check();},onLoad:async outcome=>{
  const url=new URL(outcome.kind==='cid'?location.href:outcome.href);if(outcome.kind==='cid')url.hash=outcome.cid;
  location.hash=url.hash;
}});

publishing=mountPublishing({feedback:config.feedback,apptronBase:apptronPin.baseUrl,container:workspace.shell.drawer.body,getSnapshot:()=>({src:source.value,pos:positions}),onDetached:result=>void libraryPanel?.published(result),onLoad:async(value,savedCid)=>{
  aiUI?.cancel();void libraryPanel?.opened(value,savedCid?{kind:'cid',source:savedCid}:{record:false});
  loadRevision++;workspace.shell.drawer.dialog.close();workspace.opened();source.value=value.src;positions=value.pos;cid=savedCid;if(savedCid){const url=new URL(location.href);url.hash=savedCid;url.search='';history.replaceState(null,'',url);}$('language').value='';check();
},onSaved:async(savedCid,_fingerprint,href)=>{cid=savedCid;history.replaceState(null,'',href);}});

const checkButton=document.createElement('button');checkButton.id='check-now';checkButton.textContent='Check';checkButton.onclick=()=>{aiHold=false;check();};workspace.shell.toolbar.prepend(checkButton);
const snapshot=()=>type.normalize({src:source.value,gripeline:{language:$('language').value,portable:$('portable').checked,pos:positions}});
aiUI=await mountClientAi({config,type,urlState,getSnapshot:snapshot,getFingerprint:()=>JSON.stringify(snapshot()),container:workspace.shell.drawer.body,toolbar:workspace.shell.toolbar,status:message=>$('status').textContent=message,onApply:doc=>{aiHold=true;clearTimeout(timer);publishing.cancelLoad();publishing.discardSnapshot();libraryPanel?.cancelLoad();loadRevision++;cid=null;invalidate();source.value=doc.src;workspace.saveDraft();void libraryPanel?.opened(doc,{record:false});$('status').textContent='Change accepted — press Check, then review the bash before running.';}});

const chooser=createSampleChooser({ai:aiUI?.ai,catalog:aiCatalog,urlState:{build:doc=>urlState.build(doc,{run:false})},container:workspace.shell.drawer.body});
chooser.section.id='ai-starting-point';
workspace.shell.header.querySelector('.fk-more').addEventListener('click',()=>void chooser.refresh());addEventListener('pagehide',()=>chooser.destroy(),{once:true});

const libraryTitle=doc=>doc?.src?.split('\n').map(line=>line.replace(/^\s*(?:#+|\/\/+)\s?/,'').trim()).find(Boolean)??'';
try{
  const library=await openLibrary({config,type,describe:libraryTitle});
  libraryPanel=createLibraryPanel({library,store:publishing.store,urlState,getSnapshot:snapshot,getFingerprint:()=>JSON.stringify(snapshot()),container:workspace.shell.toolbar,drafts:workspace.drafts,onLoad:async doc=>{
    aiUI?.cancel();publishing.cancelLoad();publishing.discardSnapshot();loadRevision++;workspace.opened();cid=null;
    source.value=doc.src;positions=doc.gripeline.pos;$('language').value=doc.gripeline.language;$('portable').checked=doc.gripeline.portable;
    $('status').textContent='Library revision loaded — press Check.';
  }});
}catch(error){failed(error,'Opening the library');}
if(libraryPanel&&initialOpened){void libraryPanel.opened(initialOpened.state,initialOpened.args);initialOpened=null;}
if(new URLSearchParams(location.hash.slice(1)).has('hashbin_publish')){
  await publishing.published(location.hash);
  if(new URLSearchParams(location.hash.slice(1)).has('hashbin_publish'))history.replaceState(null,'',location.pathname);
}
