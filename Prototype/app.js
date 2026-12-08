const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), uid=()=>crypto.randomUUID();
const Inline=Quill.import('blots/inline');
class Anchor extends Inline{
 static create(value){const node=super.create();node.dataset.ids=value;return node}
 static formats(node){return node.dataset.ids}
}
Anchor.blotName='anchor';Anchor.tagName='SPAN';Anchor.className='story-anchor';Quill.register(Anchor);
class HorizontalRule extends Quill.import('blots/block/embed') {}
HorizontalRule.blotName='horizontalRule';
HorizontalRule.tagName='HR';
Quill.register(HorizontalRule);
const q=new Quill('#editor',{modules:{toolbar:false,history:{userOnly:true,maxStack:0}}});
const Delta=Quill.import('delta');
const types=['Uncategorized','Foreshadowing','Object','Character','Plot thread','Worldbuilding'],roles=['Setup','Callback','Payoff','Mention'];
const sample={name:'The Tidemaker',chapters:[],notes:[],characters:['Mara','Elias']};
const scenes=[
['The last ferry','By the time Mara reached the landing, the tide had covered the lowest step. The ferryman stood beside an empty boat, winding a brass watch.','“It loses a minute every crossing,” he said.','She took the watch. The second hand moved backwards.','On the far bank, a woman folded a red umbrella and disappeared into the reeds.'],
['A room above the quay','Elias had left the window open. Salt had dried in a white line across the sill.','On the mantel stood an empty frame. Someone had removed the photograph.'],
['The second crossing','The ferry bell sounded through the fog. Mara counted the strokes.','The brass watch clicked twice. Somewhere below the deck a latch sprang free.','She lifted the hatch and smelled wet paper.'],
['The rain ledger','At noon the woman returned with the red umbrella. She set it beside the ledger and waited for Mara to recognize her handwriting.'],
['A minute returned','Inside the watch case Mara found the missing minute engraved as a tide mark. She set the hands together. The harbor clock began to move again.']
];
const seeds=[[0,2,'Broken watch','Setup'],[2,1,'Broken watch','Callback'],[4,0,'Broken watch','Payoff'],[0,3,'Red umbrella','Setup'],[3,0,'Red umbrella','Callback'],[1,1,'Missing photograph','Setup']];
for(const [c,[title,...lines]] of scenes.entries()){
 const ops=[];for(const [i,line] of lines.entries()){const seed=seeds.find(x=>x[0]===c&&x[1]===i),op={insert:line};if(seed){const id=uid();sample.notes.push({id,c,name:seed[2],role:seed[3],type:'Foreshadowing',character:'Mara',purpose:'',importance:'Normal',plan:seed[2]==='Missing photograph'?'5':''});op.attributes={anchor:id}}ops.push(op,{insert:'\n'})}sample.chapters.push({title,ops})
}
const savedLibrary=JSON.parse(localStorage.getItem('folio-v1')||'null');
let library=savedLibrary||{books:[sample],active:0,key:'Alt+A'}, book=library.books[library.active],ch=0,view='timeline',zoom=1,loading=false,range=null,selected=null;
installPresentationManuscript(library);
if(!savedLibrary)library.active=library.books.findIndex(manuscript=>manuscript.exampleId==='tidemaker-presentation-v1');
simplifyDemoThreadNames(library);
book=library.books[library.active];
let returnPosition=null;
let overviewThread=null,overviewOccurrence=null;
const openRelatedPassages=new Set();
const overviewScroll={timeline:{top:0,left:0},table:{top:0},analysis:{top:0}};
let renderedOverview=null,lastThreadView='timeline';
const manuscriptScroll=$('editor').parentElement;
function updateReturnButton(){
 const origin=returnPosition?book.chapters.indexOf(returnPosition.chapter):-1;
 $('passageReturn').hidden=origin<0;
 if(origin>=0)$('returnToPassage').textContent='Return to Ch. '+(origin+1)
}
function clearReturnPosition(){
 returnPosition=null;updateReturnButton()
}
$('dismissPassageReturn').onclick=clearReturnPosition;
$('returnToPassage').onclick=()=>{
 const origin=returnPosition;
 if(!origin)return;
 const index=book.chapters.indexOf(origin.chapter);
 clearReturnPosition();overviewOccurrence=null;syncOverviewSelection();
 if(index<0)return;
 if(index!==ch)openChapter(index);else closeCards();
 if(origin.selection){
  const start=Math.min(origin.selection.index,Math.max(0,q.getLength()-1));
  const length=Math.min(origin.selection.length,q.getLength()-1-start);
  q.setSelection(start,length,'silent');
  range={index:start,length};
 }
 manuscriptScroll.scrollTop=origin.scrollTop;
};
function save(){try{localStorage.setItem('folio-v1',JSON.stringify(library));$('saved').textContent='Saved locally'}catch{$('saved').textContent='Storage full — changes in memory'}}
function openChapter(i){closeCards();loading=true;ch=i;q.setContents(book.chapters[i].ops,'silent');range=null;$('chapterTitle').value=book.chapters[i].title;$('chapterNo').textContent='CHAPTER '+String(i+1).padStart(2,'0');$('book').textContent=$('sideTitle').textContent=book.name;loading=false;updateFormatButtons();refreshHighlights();drawChapters();updateCurrentChapterTick();updateAnalysisReadingChapter();counts();manuscriptScroll.scrollTop=0;updateReturnButton()}
function drawChapters(){$('chapterHeading').textContent='Chapters ('+book.chapters.length+')';$('chapters').innerHTML=book.chapters.map((c,i)=>'<button class="chapter '+(ch===i?'active':'')+'" data-ch="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(c.title)+'</button>').join('')}
function counts(){$('count').textContent='Chapter '+(ch+1)+' of '+book.chapters.length+'　 ·　'+(q.getText().trim().match(/\S+/g)||[]).length+' words'}
function updateFormatButtons(){syncAlignment();
 const selection=q.getSelection();
 const formats=selection?q.getFormat(selection):{};
 for(const action of ['Bold','Italic','Underline']){
  const button=document.querySelector('.tools [data-act="'+action+'"]');
  button.setAttribute('aria-pressed',String(formats[action.toLowerCase()]===true));
 }
}
q.on('editor-change',()=>queueMicrotask(updateFormatButtons));
q.on('selection-change',r=>{if(r)range=r});
const chapterHistory=new WeakMap();
let applyingHistory=false, annotationChange=false, pendingUnlink=null, toastTimer;
function history(){
 const chapter=book.chapters[ch];
 if(!chapterHistory.has(chapter))chapterHistory.set(chapter,{undo:[],redo:[]});
 return chapterHistory.get(chapter)
}
function remember(change){
 const stack=history();
 stack.undo.push(change);stack.redo.length=0;
 if(stack.undo.length>100)stack.undo.shift()
}
function finishAnnotation(before,notes){
 const after=q.getContents();
 const original=new Map(notes.map(note=>[note.id,note]));
 const updated=new Map(book.notes.map(note=>[note.id,note]));
 const ids=new Set([...original.keys(),...updated.keys()]);
 const changed=[...ids].filter(id=>JSON.stringify(original.get(id))!==JSON.stringify(updated.get(id)));
 const metadata=changed.map(id=>({id,undo:original.get(id),redo:structuredClone(updated.get(id))}));
 remember({undo:after.diff(before),redo:before.diff(after),metadata});
 save();counts();draw();
}
q.on('text-change',(delta,before,source)=>{
 if(loading)return;
 book.chapters[ch].ops=q.getContents().ops;
 if(returnPosition?.chapter===book.chapters[ch]&&returnPosition.selection){
  const {index,length}=returnPosition.selection;
  const start=delta.transformPosition(index,false);
  const end=delta.transformPosition(index+length,true);
  returnPosition.selection={index:start,length:Math.max(0,end-start)};
 }
 if(pendingUnlink?.chapter===book.chapters[ch]){
  for(const span of pendingUnlink.spans){
   span.start=delta.transformPosition(span.start,false);
   span.end=delta.transformPosition(span.end,true);
  }
 }
 if(annotationChange||applyingHistory)return;
 if(source==='user')remember({undo:delta.invert(before),redo:delta});
 save();counts();draw()
});
function hideUnlinkToast(){
 clearTimeout(toastTimer);pendingUnlink=null;$('unlinkToast').hidden=true
}
function changeHistory(direction){
 const stack=history(),change=stack[direction].pop();
 if(!change)return;
 stack[direction==='undo'?'redo':'undo'].push(change);
 if(pendingUnlink?.change===change)hideUnlinkToast();
 applyingHistory=true;
 try{
  for(const item of change.metadata||[]){
   const index=book.notes.findIndex(note=>note.id===item.id);
   if(item[direction]){
    const note=structuredClone(item[direction]);
    if(index<0)book.notes.push(note);else book.notes[index]=note;
   }else if(index>=0)book.notes.splice(index,1);
  }
  q.updateContents(change[direction],'user');
 }finally{applyingHistory=false}
 selected=null;closeCards();save();counts();draw()
}
function unlinkAnnotation(note){
 if(note.c!==ch)openChapter(note.c);
 const before=q.getContents(),notes=structuredClone(book.notes),spans=passageSpans(note);
 hideUnlinkToast();
 annotationChange=true;
 try{
  book.notes=book.notes.filter(n=>n.id!==note.id);
  mark(note.id,{index:0,length:q.getLength()},false);
 }finally{annotationChange=false}
 finishAnnotation(before,notes);
 selected=null;renderCards(cardIds());
 pendingUnlink={book,chapter:book.chapters[ch],note,spans,change:history().undo.at(-1)};
 $('unlinkToast').hidden=false;toastTimer=setTimeout(hideUnlinkToast,8000)
}
$('undoUnlink').onclick=()=>{
 const pending=pendingUnlink;
 if(!pending||pending.book!==book)return;
 const index=book.chapters.indexOf(pending.chapter);
 hideUnlinkToast();
 if(index<0)return;
 if(index!==ch)openChapter(index);
 if(history().undo.at(-1)===pending.change){changeHistory('undo');return}
 if(book.notes.some(n=>n.id===pending.note.id))return;
 const before=q.getContents(),notes=structuredClone(book.notes);
 annotationChange=true;
 try{
  book.notes.push({...pending.note,c:index});
  for(const {start,end} of pending.spans)if(end>start)mark(pending.note.id,{index:start,length:end-start},true);
 }finally{annotationChange=false}
 finishAnnotation(before,notes)
};

$('chapterTitle').oninput=e=>{book.chapters[ch].title=e.target.value;save();drawChapters();if(view==='analysis')renderAnalysisChapter()};
const opt=xs=>xs.map(x=>'<option>'+esc(x)+'</option>').join('');
$('type').innerHTML=opt(['All types',...types]);$('status').innerHTML='<option>All statuses</option><hr><option>Resolved</option><option>Unresolved</option>'+
 '<option value="Planned">&nbsp;&nbsp;&nbsp;Planned</option><option value="Unplanned">&nbsp;&nbsp;&nbsp;Unplanned</option><hr><option>Mention-only</option>';
function annotationPositions(){
 const positions=new Map();
 for(const [chapterIndex,chapter] of book.chapters.entries()){
  let offset=0;
  for(const op of chapter.ops){
   for(const id of op.attributes?.anchor?.split(' ')||[]){
    if(!positions.has(id))positions.set(id,{chapter:chapterIndex,offset});
   }
   offset+=typeof op.insert==='string'?op.insert.length:1
  }
 }
 return positions
}
function compareAnnotations(a,b,positions){
 return a.c-b.c||(positions.get(a.id)?.offset??Infinity)-(positions.get(b.id)?.offset??Infinity)
}
function getOrderedAnnotations(notes,positions=annotationPositions()){
 return notes.filter(note=>positions.get(note.id)?.chapter===note.c)
  .sort((a,b)=>compareAnnotations(a,b,positions))
}
function computeThreadState(ordered,chapterCount=0){
 const named=Boolean(ordered[0]?.name);
 let resolution='Not applicable',activePlan=null;
 const occurrences=[],chapterStates=[];
 let nextChapter=0;
 for(const note of ordered){
  while(nextChapter<Math.min(note.c,chapterCount)){
   chapterStates.push(resolution);nextChapter++
  }
  if(named){
   const roles=note.role.split(' + ');
   // A combined passage closes any old setup before opening a new one.
   if(roles.includes('Payoff')&&resolution==='Unresolved'){
    resolution='Resolved';activePlan=null;
   }
   if(roles.includes('Setup')){
    resolution='Unresolved';
    activePlan=parseChapterPlan(note.plan)||activePlan;
   }
  }
  occurrences.push({note,resolution});
 }
 while(nextChapter<chapterCount){chapterStates.push(resolution);nextChapter++}
 return {
  resolution,planning:resolution==='Unresolved'?(activePlan?'Planned':'Unplanned'):null,
  activePlan,mentionOnly:named&&ordered.every(note=>note.role==='Mention'),occurrences,chapterStates
 }
}
function threadStatus(model){
 return model.planning||(model.resolution==='Resolved'?'Resolved':'—')
}
function marker(n){return n.role.split(' + ').map(role=>'<i aria-hidden="true" class="role-dot '+role.toLowerCase()+'"></i>').join('')}
function parseChapterPlan(value){
 const text=(value||'').trim();
 if(!/^\d+(?:\s*[-–]\s*\d+)?$/.test(text))return null;
 const [first,last=first]=text.split(/[-–]/).map(Number);
 return Number.isSafeInteger(first)&&Number.isSafeInteger(last)&&first>=1&&last>=first?{first,last,text}:null
}
function showPlanError(input){
 const dialog=$('planError');
 input.setAttribute('aria-invalid','true');
 dialog.addEventListener('close',()=>{input.focus();input.select()},{once:true});
 input.addEventListener('input',()=>input.removeAttribute('aria-invalid'),{once:true});
 dialog.showModal()
}
function timelineLines(notes,pos,model=computeThreadState(notes)){
 if(!notes.length||!notes[0].name)return '';
 const windowPlan=model.activePlan;
 let resolution='Not applicable',previous=null,html='';
 function segment(start,end,style){
  return '<span aria-hidden="true" class="line '+style+'" style="left:'+pos(start)+'%;width:'+(pos(end)-pos(start))+'%"></span>'
 }
 for(const occurrence of model.occurrences){
  const note=occurrence.note;
  if(previous!==null&&note.c>previous){
   if(resolution==='Unresolved')html+=segment(previous,note.c,'setup-span');
   else if(resolution==='Resolved')html+=segment(previous,note.c,'after-payoff');
   else if(model.mentionOnly)html+=segment(previous,note.c,'recurring-span');
  }
  resolution=occurrence.resolution;
  previous=note.c;
 }
 if(model.resolution==='Unresolved'){
  const end=Math.max(book.chapters.length,windowPlan?.last||0)-1;
  if(previous<end)html+=segment(previous,end,'unresolved-span');
 }
 if(windowPlan){
  const start=windowPlan.first-1,end=windowPlan.last-1;
  if(start<end)html+=segment(start,end,'plan-window');
  else html+='<span class="plan-target role-dot planned-payoff" style="left:'+pos(start)+'%" role="img" aria-label="Planned payoff in chapter '+windowPlan.first+'" data-hint="Planned payoff · Ch. '+windowPlan.first+'"></span>';
 }
 return html
}
function chapterPosition(index,extent){return 100*(index+.5)/extent}
function updateCurrentChapterTick(extent){
 const axis=$('plot').querySelector('.axis');
 if(!axis)return;
 extent=extent??Number(axis.dataset.extent);
 axis.dataset.extent=extent;
 const plot=$('plot');
 plot.style.setProperty('--chapter-start',100*ch/extent+'%');
 plot.style.setProperty('--chapter-end',100*(ch+1)/extent+'%');
 const step=Math.max(1,Math.ceil(extent/(7*zoom)));
 const ticks=new Set([ch,extent-1]);
 for(let i=0;i<extent;i+=step)ticks.add(i);
 axis.innerHTML=[...ticks].sort((a,b)=>a-b).map(i=>{
  const active=i===ch?' aria-current="location" data-hint="Current chapter"':'';
  return '<span'+active+' style="left:'+(chapterPosition(i,extent))+'%">'+(i+1)+'</span>'
 }).join('')
}
const expandedTableThreads=new Set();
function overviewThreads(){
 const groups=new Map();
 const category=view!=='analysis'&&$('type').selectedIndex?$('type').value:'';
 for(const note of book.notes){
  if(category&&!note.name&&note.type!==category)continue;
  const key=note.name?threadKey(note):'';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(note)
 }
 const positions=annotationPositions();
 const inOrder=(a,b)=>compareAnnotations(a,b,positions);
 return [...groups].map(([key,notes])=>{
  const live=getOrderedAnnotations(notes,positions);
  const model=computeThreadState(live,book.chapters.length);
  const name=notes[0].name;
  return {key,notes,live,name,type:notes[0].type,model,status:threadStatus(model),
   plan:model.activePlan,first:live[0],last:live.at(-1),inOrder}
 })
}
function visibleThreads(threads){
 const query=$('threadSearch').value.trim().toLowerCase();
 const category=$('type').selectedIndex?$('type').value:'';
 const status=$('status').selectedIndex?$('status').value:'';
 const unresolved=thread=>thread.model.resolution==='Unresolved';
 const matches=threads.filter(thread=>{
  if(query&&!(thread.name||'Unassigned passages').toLowerCase().includes(query))return false;
  if(category&&thread.type!==category)return false;
  if(status==='Unresolved')return unresolved(thread);
  if(status==='Mention-only')return thread.model.mentionOnly;
  return !status||thread.status===status
 });
 const byName=(a,b)=>a.name.localeCompare(b.name)||a.type.localeCompare(b.type);
 const byFirst=(a,b)=>a.first&&b.first?a.inOrder(a.first,b.first):Number(!a.first)-Number(!b.first);
 const span=thread=>thread.first?thread.last.c-thread.first.c:-1;
 const orders={
  name:byName,
  unresolved:(a,b)=>Number(unresolved(b))-Number(unresolved(a)),
  planned:(a,b)=>(a.plan?.first??Infinity)-(b.plan?.first??Infinity),
  last:(a,b)=>a.last&&b.last?a.inOrder(b.last,a.last):Number(!a.last)-Number(!b.last),
  count:(a,b)=>b.live.length-a.live.length,
  span:(a,b)=>span(b)-span(a)
 };
 const order=orders[$('threadSort').value]||byFirst;
 return matches.sort((a,b)=>order(a,b)||byFirst(a,b)||byName(a,b))
}
function tableThread(thread,index){
 const {key,name,type,live,status,plan}=thread;
 const expanded=expandedTableThreads.has(key);
 const rowId='thread-passages-'+index;
 const category=name?'<small>'+esc(type)+'</small>':'';
 const passages=live.map(note=>'<li><button type="button" data-id="'+esc(note.id)+'">'+
  '<span class="table-role-icons">'+marker(note)+'</span><span>Ch. '+(note.c+1)+' · '+esc(note.role)+'</span><span aria-hidden="true">→</span></button></li>').join('');
 const toggle=live.length?'<button type="button" class="passage-count" data-table-thread="'+esc(key)+
  '" aria-controls="'+rowId+'" aria-expanded="'+expanded+'" aria-label="'+live.length+' passages for '+esc(name||'Unassigned passages')+'">'+live.length+
  '<span aria-hidden="true">'+(expanded?'▾':'▸')+'</span></button>':'0';
 return '<tr data-thread="'+esc(key)+'"><th scope="row"><span class="table-thread-name"><span class="category-dot" aria-hidden="true" style="background:'+
  (categoryDotColors[name?type:'Uncategorized']||categoryDotColors.Uncategorized)+'"></span><span>'+esc(name||'Unassigned passages')+
  category+'</span></span></th><td>'+toggle+'</td><td class="overview-status">'+(statusLabel(status)||'—')+
  (plan&&status==='Planned'?'<span class="table-plan">· Ch. '+esc(plan.text)+'</span>':'')+'</td></tr>'+
  (live.length?'<tr id="'+rowId+'" class="table-passage-row"'+(expanded?'':' hidden')+'><td colspan="3"><ul>'+passages+'</ul></td></tr>':'')
}
function rememberOverviewScroll(){
 if(!renderedOverview||$('panel').hidden)return;
 const scroll=overviewScroll[renderedOverview];
 scroll.top=$('panel').scrollTop;
 if(renderedOverview==='timeline')scroll.left=$('timeScroll').scrollLeft;
 if(renderedOverview==='analysis')rememberAnalysisScroll();
}
function restoreOverviewScroll(){
 const scroll=overviewScroll[view];
 if(view==='timeline'&&$('timeScroll')){
  $('timeScroll').scrollLeft=scroll.left;
  $('plot').querySelector('.axis-header').scrollLeft=$('timeScroll').scrollLeft;
 }
 if(view==='analysis')restoreAnalysisScroll();
 $('panel').scrollTop=scroll.top
}
function draw(){ refreshHighlights();
 rememberOverviewScroll();
 if(view!=='analysis')closeAnalysisChapter();
 for(const tab of ['timeline','table','analysis']){
  $(tab).classList.toggle('active',view===tab);
  $(tab).setAttribute('aria-pressed',String(view===tab));
 }
 $('panel').querySelector('.overview-controls').hidden=view==='analysis';
 const threads=overviewThreads();
 if(view==='analysis'){
  renderAnalysis(threads);
  restoreOverviewScroll();
  renderedOverview=view;
  return
 }
 lastThreadView=view;
 const visible=visibleThreads(threads);
 const extent=Math.max(book.chapters.length,...threads.map(thread=>thread.plan?.last||0));
 const pos=c=>chapterPosition(c,extent);
 let rows='';
 if(view==='table')rows=visible.map(tableThread).join('');
 else for(const {key,notes:ns,live,status:s,plan,model} of visible){
  const a=ns[0],title=esc(a.name||'Unassigned passages');
 const lanes=new Map();rows+='<div class="thread" tabindex="-1" data-thread="'+esc(key)+'"><strong class="timeline-thread-name">'+(a.name?'<span class="timeline-category-bar" aria-hidden="true" data-hint="'+esc(a.type)+'" style="background:'+(categoryDotColors[a.type]||categoryDotColors.Uncategorized)+'"></span>':'')+''+title+'</strong><small class="timeline-status overview-status">'+statusLabel(s)+'</small><div class="rail" style="height:'+Math.max(34,...live.map(n=>live.filter(x=>x.c===n.c).length*24+10))+'px">'+timelineLines(live,pos,model)+live.map(n=>{const lane=lanes.get(n.c)||0;lanes.set(n.c,lane+1);return (lane?'<span class="lane-stem" style="left:'+pos(n.c)+'%;height:'+lane*24+'px"></span>':'')+'<button class="node" style="left:'+pos(n.c)+'%;top:'+(4+lane*24)+'px" data-id="'+esc(n.id)+'" aria-label="'+esc(n.name+' '+n.role+' chapter '+(n.c+1))+'" data-hint="'+esc(n.role)+' · Chapter '+(n.c+1)+'">'+marker(n)+'</button>'}).join('')+'</div>'+(plan?'<small>Planned · Ch. '+esc(plan.text)+(book.chapters.length>plan.last?' · Past planned window':'')+'</small><br>':'')+ns.filter(n=>!live.includes(n)).map(n=>'<button data-id="'+esc(n.id)+'">Passage removed · '+n.role+'</button>').join('')+'</div>'}
 $('plot').innerHTML=view==='table'?'<table class="thread-table"><thead><tr><th scope="col">Thread</th><th scope="col">Passages</th><th scope="col">Status</th></tr></thead><tbody>'+rows+'</tbody></table>':'<div class="legend"><span class="symbol-key"><i class="role-dot setup"></i>Setup</span> <span class="symbol-key"><i class="role-dot callback"></i>Callback</span> <span class="symbol-key"><i class="role-dot mention"></i>Mention</span> <span class="symbol-key"><i class="role-dot payoff"></i>Payoff</span> <span class="symbol-key"><i class="role-dot planned-payoff"></i>Planned payoff</span><br><span class="span-key"></span> Setup span　<span class="span-key recurring-span"></span> Recurring appearances　<span class="span-key unresolved-span"></span> Unresolved　<span class="span-key plan-window"></span> Planned payoff range</div><div class="section">Chapters <div><button data-zoom="-1">−</button><button data-zoom="1">＋</button><button data-zoom="fit">Fit</button></div></div><div class="axis-header"><div class="axis-track"><div class="axis"></div></div></div><div id="timeScroll"><div class="timeline-canvas">'+rows+'</div></div>';
 $('plot').style.setProperty('--timeline-width',zoom*100+'%');
 updateCurrentChapterTick(extent);
 if(!rows)$('plot').insertAdjacentHTML('beforeend','<p>No matching threads.</p>');
 restoreOverviewScroll();
 renderedOverview=view;
 syncOverviewSelection();
}
let cardAnchor=null,pinned=false;
function rememberRelatedPassages(){
 for(const section of $('details').querySelectorAll('.related-passages')){
  const id=section.closest('[data-note]').dataset.note;
  if(section.open)openRelatedPassages.add(id);else openRelatedPassages.delete(id);
 }
}
function closeCards(){rememberRelatedPassages();cardAnchor=null;pinned=false;$('details').replaceChildren();$('details').hidden=true}
function placeCards(){
 const box=$('details');if(!cardAnchor?.isConnected){closeCards();return}
 const rect=cardAnchor.getBoundingClientRect(),height=box.offsetHeight;
 box.style.left=Math.max(8,Math.min(innerWidth-box.offsetWidth-8,rect.left))+'px';
 const top=rect.bottom+height+8<=innerHeight?rect.bottom+5:rect.top-height-5;
 box.style.top=Math.max(8,Math.min(innerHeight-height-8,top))+'px';
}
function threadKey(note){return JSON.stringify([note.type,note.name])}
function overviewThreadKey(note){return note.name?threadKey(note):''}
function selectOverviewThread(note){
 overviewThread={id:note.id,key:overviewThreadKey(note)}
}
function syncOverviewSelection(){
 if(overviewOccurrence&&!book.notes.some(note=>note.id===overviewOccurrence))overviewOccurrence=null;
 if(overviewThread){
  const representative=book.notes.find(note=>note.id===overviewThread.id)||
   book.notes.find(note=>overviewThreadKey(note)===overviewThread.key);
  if(representative)selectOverviewThread(representative);else overviewThread=null;
 }
 for(const row of $('plot').querySelectorAll('[data-thread]')){
  row.classList.toggle('thread-selected',row.dataset.thread===overviewThread?.key);
 }
 for(const button of $('plot').querySelectorAll('button[data-id]')){
  if(button.dataset.id===overviewOccurrence)button.setAttribute('aria-current','true');
  else button.removeAttribute('aria-current');
 }
}
function threadNotes(note){return book.notes.filter(n=>n.name&&threadKey(n)===threadKey(note))}
function relatedPassages(note,related){
 if(!related.length)return '';
 const items=related.map(n=>{
  const label='Chapter '+(n.c+1)+' · '+esc(n.role);
  return n.id===note.id?'<li aria-current="true">'+label+' </li>':
   '<li><button type="button" data-id="'+esc(n.id)+'">'+label+'<span aria-hidden="true">→</span></button></li>'
 }).join('');
 return '<details class="related-passages"'+(openRelatedPassages.has(note.id)?' open':'')+'><summary>Related passages ('+related.length+')</summary><ul>'+items+'</ul></details>'
}
function showThreadInOverview(note){
 const wasHidden=$('panel').hidden;
 $('panel').hidden=$('divider').hidden=false;
 if(wasHidden)restoreOverviewScroll();
 if(view==='analysis')view=lastThreadView;
 const key=overviewThreadKey(note);
 if(!visibleThreads(overviewThreads()).some(thread=>thread.key===key)){
  $('type').selectedIndex=$('status').selectedIndex=0;
  $('threadSearch').value='';
 }
 if(view==='table')expandedTableThreads.add(key);
 selectOverviewThread(note);
 overviewOccurrence=note.id;
 draw();closeCards();
 const plot=$('plot');
 const occurrence=plot.querySelector('button[data-id="'+CSS.escape(note.id)+'"]');
 const row=[...plot.querySelectorAll('[data-thread]')].find(element=>element.dataset.thread===key);
 const target=occurrence||row;
 if(target){
  if(view==='timeline'&&row)revealTimelineThread(row,occurrence);
  else target.scrollIntoView({block:'nearest',inline:'nearest'});
  target.focus({preventScroll:true});
 }
}
function revealTimelineThread(row,occurrence){
 const panel=$('panel'),scroller=$('timeScroll');
 const bounds=panel.getBoundingClientRect();
 const headerHeight=$('plot').querySelector('.axis-header').offsetHeight;
 const top=bounds.top+panel.clientTop+headerHeight+8;
 const bottom=bounds.top+panel.clientTop+panel.clientHeight-8;
 const thread=row.getBoundingClientRect();
 const offset=Math.max(0,(bottom-top-thread.height)/2);
 panel.scrollTop+=thread.top-top-offset;
 if(!occurrence)return;
 const rail=scroller.getBoundingClientRect(),marker=occurrence.getBoundingClientRect();
 if(marker.left<rail.left+8||marker.right>rail.right-8){
  scroller.scrollLeft+=(marker.left+marker.right-rail.left-rail.right)/2;
 }
}
function editThread(note){
 const members=threadNotes(note);
 modal('Edit story thread',field('Thread name','name',note.name)+choices('Category','type',types,[note.type],false)+'<p id="threadError" role="alert"></p>',v=>{
  const name=v.name.trim();
  if(!name||book.notes.some(n=>!members.includes(n)&&n.type===v.type&&n.name.toLowerCase()===name.toLowerCase())){
   $('threadError').textContent=name?'A thread with this name and category already exists.':'Enter a thread name.';
   return false
  }
  const before=q.getContents(),notes=structuredClone(book.notes);
  for(const n of members){n.name=name;n.type=v.type}
  finishAnnotation(before,notes);detail(note)
 });
}
function statusLabel(status){
 const icons={Resolved:'✓',Unresolved:'○',Planned:'',Unplanned:'?'};
 if(!(status in icons))return '';
 return '<span class="card-status status-'+status.toLowerCase()+'"><span class="status-icon" aria-hidden="true">'+icons[status]+'</span>'+status+'</span>'
}
function cardPurpose(purpose,preview){
 const value=purpose?.trim();if(!value)return '';
 const words=[...value.matchAll(/\S+/g)];
 if(words.length<=25)return '<p class="card-purpose">'+esc(value)+'</p>';
 const end=words[25].index;
 return '<p class="card-purpose"><span>'+esc(value.slice(0,end).trimEnd())+'</span><span hidden>'+esc(value.slice(value.slice(0,end).trimEnd().length))+'</span><span class="purpose-ellipsis">…</span>'+
  (preview?'':' <button type="button" class="purpose-toggle" aria-expanded="false">[Expand]</button>')+'</p>'
}
$('details').addEventListener('click',event=>{
 const button=event.target.closest('.purpose-toggle');if(!button)return;
 const expanded=button.getAttribute('aria-expanded')==='true';
 button.setAttribute('aria-expanded',String(!expanded));
 button.textContent=expanded?'[Expand]':'[Collapse]';
 button.parentElement.children[1].hidden=expanded;
 button.parentElement.children[2].hidden=!expanded;
 placeCards()
});
function renderCards(ids,anchor=null,preview=false){
 rememberRelatedPassages();
 const first=q.root.querySelector('[data-ids~="'+CSS.escape(ids[0]||'none')+'"]');
 cardAnchor=anchor||(cardAnchor?.isConnected?cardAnchor:first)||$('plot');
 pinned=!preview;$('details').hidden=false;$('details').classList.toggle('preview',preview);
 const notes=ids.map(id=>book.notes.find(n=>n.id===id)).filter(Boolean);
 const positions=annotationPositions();
 $('details').innerHTML=notes.map(n=>{
  const related=getOrderedAnnotations(threadNotes(n),positions);
  const model=computeThreadState(related);
  return `<section class="annotation-card" data-note="${esc(n.id)}" style="border-left-color:${typeColors[n.type]||'#ccc'}">
 <strong>${esc(n.name||"Unassigned passage")}</strong>${["High","Low"].includes(n.importance)?'<span class="importance-tag" aria-label="Importance: '+n.importance+'">'+n.importance+'</span>':''}<p class="card-meta"><span>${esc(n.type)} · ${esc(n.role)}</span>${statusLabel(threadStatus(model))}</p>
 ${cardPurpose(n.purpose,preview)}
 ${!preview&&model.activePlan?'<p>Planned payoff: '+esc(model.activePlan.text)+'</p>':''}
 ${preview?'':'<div class="card-actions">'+(n.name?'<button data-act="Show thread">Show in Overview</button>':'')+'<button data-act="Edit annotation">Edit annotation</button>'+(n.name?'<button data-act="Edit thread">Edit thread</button>':'')+'<button data-act="Unlink">Unlink</button></div>'}
 ${preview||!n.name?'':relatedPassages(n,related)}</section>`
 }).join('');
 if(notes.length)placeCards();else closeCards();
}
function cardIds(){return [...$('details').querySelectorAll('[data-note]')].map(el=>el.dataset.note)}
function detail(n,expanded=false){
 const ids=new Set([n.id]);
 for(const op of book.chapters[n.c].ops){
  const group=op.attributes?.anchor?.split(' ')||[];
  if(group.includes(n.id))group.forEach(id=>ids.add(id));
 }
 renderCards([...ids],q.root.querySelector('[data-ids~="'+CSS.escape(n.id)+'"]'));
 if(expanded){
  const related=$('details').querySelector('[data-note="'+CSS.escape(n.id)+'"] .related-passages');
  if(related){related.open=true;openRelatedPassages.add(n.id);placeCards()}
 }
}
function passageSpans(note){
 const spans=[];
 let offset=0;
 for(const op of book.chapters[note.c]?.ops||[]){
  const length=typeof op.insert==='string'?op.insert.length:1;
  if(op.attributes?.anchor?.split(' ').includes(note.id))spans.push({start:offset,end:offset+length});
  offset+=length;
 }
 return spans
}
function jump(note,expanded=false){
 if(!note)return;
 const spans=passageSpans(note);
 if(!spans.length){detail(note,expanded);return}
 const selection=q.getSelection()||range;
 const alreadyHere=note.c===ch&&selection&&spans.some(span=>selection.index>=span.start&&selection.index<span.end);
 if(!returnPosition&&!alreadyHere){
  returnPosition={chapter:book.chapters[ch],selection:selection?{...selection}:null,scrollTop:manuscriptScroll.scrollTop};
  updateReturnButton();
 }
 overviewOccurrence=note.id;selectOverviewThread(note);syncOverviewSelection();
 if(note.c!==ch)openChapter(note.c);
 range={index:spans[0].start,length:0};
 q.setSelection(range,'silent');q.scrollSelectionIntoView();
 detail(note,expanded)
}
function field(label,name,value='',list=null){return '<label>'+label+(list?'<select name="'+name+'">'+list.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>':'<input name="'+name+'" value="'+esc(value)+'">')+'</label>'}
function modal(title,html,done,submitLabel='Save'){$('modal').classList.toggle('annotation-dialog',title==='Annotate passage'||title==='Edit annotation');form.querySelector('.primary').textContent=submitLabel;$('dialogTitle').textContent=title;$('fields').innerHTML=html;$('form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target);if(done(Object.fromEntries(data),data)!==false)$('modal').close()};$('modal').showModal()}
$('cancel').onclick=()=>$('modal').close();
function mark(id,r,add){let d=new Delta().retain(r.index);for(const op of q.getContents(r.index,r.length).ops){const len=typeof op.insert==='string'?op.insert.length:1;let ids=(op.attributes?.anchor||'').split(' ').filter(x=>x&&x!==id);if(add)ids.push(id);d=d.retain(len,{anchor:ids.join(' ')||null})}q.updateContents(d,'user')}
function choices(title,name,options,values,multiple){
 return '<fieldset class="choices"><legend>'+title+'</legend>'+options.map(value=>'<label><input type="'+(multiple?'checkbox':'radio')+'" name="'+name+'" value="'+esc(value)+'" '+(values.includes(value)?'checked':'')+'>'+esc(value)+'</label>').join('')+'</fieldset>';
}
function threadFields(note,prefix){
 const name=prefix+'name';
 return '<label for="thread-'+name+'">Story thread</label><div class="thread-picker">'+
 '<input id="thread-'+name+'" role="combobox" aria-autocomplete="list" aria-controls="folioOptions" aria-expanded="false" data-list="threadNames" name="'+name+'" placeholder="Choose or type a new thread" value="'+esc(note?.name)+'">'+
 '<button type="button" class="thread-picker-toggle" tabindex="-1" aria-label="Toggle thread suggestions" aria-controls="folioOptions" aria-expanded="false"></button></div>'+
 '<div class="selected-category" hidden><span class="category-dot" aria-hidden="true"></span><span></span></div>'+
 '<div data-category hidden>'+choices('Category',prefix+'type',types,[note?.type||'Uncategorized'],false)+'</div>'+
 choices('Role in this passage',prefix+'role',roles,(note?.role||'Mention').split(' + '),true);
}
function annotationDetails(note,prefix){
 return '<div class="annotation-options"><label>Narrative purpose<textarea name="'+prefix+'purpose" rows="2" placeholder="Describe the narrative purpose...">'+esc(note?.purpose)+'</textarea></label>'+
 choices('Importance',prefix+'importance',['Low','Normal','High'],[note?.importance||'Normal'],false)+
 field('Planned payoff chapter or range (e.g., 5 or 3–7)',prefix+'plan',note?.plan)+'</div>';
}
function annotation(edit=false){
 const n=edit?selected:null,r=q.getSelection()||range;
 if(!edit&&!r?.length){alert('Select a passage in the manuscript first.');return}
 const named=book.notes.filter(note=>note.name);
 const candidates=[...new Map(named.map(note=>[threadKey(note),note])).values()].sort((a,b)=>a.name.localeCompare(b.name)||a.type.localeCompare(b.type));
 const options=candidates.map(note=>'<option value="'+esc(note.name)+'" data-type="'+esc(note.type)+'"></option>').join('');
 const html='<datalist id="threadNames">'+options+'</datalist><div data-thread-fields="">'+threadFields(n,'')+annotationDetails(n,'')+'</div>'+
 '<div id="extraThreads"></div><p class="annotation-error" role="alert"></p><button type="button" id="anotherThread">＋ Also annotate in another thread</button>';
 modal(edit?'Edit annotation':'Annotate passage',html,(v,data)=>{
  const prefixes=[...$('fields').querySelectorAll('[data-thread-fields]')].map(section=>section.dataset.threadFields);
  const cards=[];
  const names=new Set();
  for(const prefix of prefixes){
   const input=$('form').elements[prefix+'name'];
   const existing=matchingThread(input),name=existing?.name||input.value.trim();
   const type=existing?.type||v[prefix+'type']||'Uncategorized';
   const key=threadKey({name:name.toLowerCase(),type});
   if((prefix&&!name)||(name&&names.has(key))){
    $('fields').querySelector('.annotation-error').textContent='Choose a different named thread for each additional annotation.';
    input.focus();return false
   }
   if(name)names.add(key);
   const selectedRoles=data.getAll(prefix+'role');
   const plan=selectedRoles.includes('Setup')?v[prefix+'plan'].trim():'';
   if(plan&&!parseChapterPlan(plan)){showPlanError($('form').elements[prefix+'plan']);return false}
   cards.push({name,type,role:selectedRoles.join(' + ')||'Mention',purpose:v[prefix+'purpose'],importance:v[prefix+'importance'],plan});
  }
  if(n&&ch!==n.c)openChapter(n.c);
  const before=q.getContents(),notes=structuredClone(book.notes);
  const entry=n||{id:uid(),c:ch};
  Object.assign(entry,cards[0]);
  const extras=cards.slice(1).map(card=>({...card,id:uid(),c:entry.c}));
  for(const card of cards){
   if(!card.name)continue;
   const key=threadKey(card);
   book.recentThreads=[key,...(book.recentThreads||[]).filter(item=>item!==key)].slice(0,5);
  }
  if(ch!==entry.c)openChapter(entry.c);
  if(!edit)book.notes.push(entry);
  book.notes.push(...extras);
  const ids=(edit?extras:[entry,...extras]).map(card=>card.id);
  if(ids.length){
   let delta=new Delta().retain(edit?0:r.index);
   const ops=edit?q.getContents().ops:q.getContents(r.index,r.length).ops;
   for(const op of ops){
    const length=typeof op.insert==='string'?op.insert.length:1;
    const anchors=op.attributes?.anchor?.split(' ')||[];
    delta=!edit||anchors.includes(entry.id)?delta.retain(length,{anchor:[...anchors,...ids].join(' ')}):delta.retain(length);
   }
   annotationChange=true;
   try{q.updateContents(delta,'user')}finally{annotationChange=false}
  }
  finishAnnotation(before,notes);detail(entry)
 });
 function matchingThread(input){
  const name=input.value.trim().toLowerCase();
  const matches=candidates.filter(x=>x.name.toLowerCase()===name);
  return matches.find(x=>x.type===input.dataset.threadType)||matches[0];
 }
 function wire(prefix){
  const form=$('form'),input=form.elements[prefix+'name'];
  const cats=[...form.querySelectorAll('[name="'+prefix+'type"]')];
  input.oninput=()=>{
   const existing=matchingThread(input);
   cats[0].closest('[data-category]').hidden=!input.value.trim()||Boolean(existing);
   const context=input.closest('[data-thread-fields]').querySelector('.selected-category');
   context.hidden=!existing;
   if(existing){
    context.lastElementChild.textContent=existing.type;
    context.firstElementChild.style.background=categoryDotColors[existing.type]||categoryDotColors.Uncategorized;
   }
   for(const c of cats){c.disabled=Boolean(existing);if(existing)c.checked=c.value===existing.type}
  };
  if(!prefix&&n)input.dataset.threadType=n.type;
  input.addEventListener('input',e=>{if(e.isTrusted)delete input.dataset.threadType},{capture:true});
  input.oninput();
  const checks=[...form.querySelectorAll('[name="'+prefix+'role"]')],mention=checks.find(c=>c.value==='Mention');
  const plan=form.elements[prefix+'plan'];
  const showPlan=()=>{plan.closest('label').hidden=!plan.value&&!checks.some(c=>c.checked&&c.value==='Setup')};
  showPlan();plan.oninput=showPlan;
  for(const c of checks)c.onchange=()=>{
   if(c===mention&&c.checked)checks.forEach(x=>x.checked=x===mention);
   else if(c.checked)mention.checked=false;
   if(!checks.some(x=>x.checked))mention.checked=true;showPlan()
  }
 }
 wire('');
 let nextThread=1;
 $('anotherThread').onclick=()=>{
  const prefix='extra'+nextThread+++'_';
  const section=document.createElement('section');
  section.className='additional-thread';section.dataset.threadFields=prefix;
  section.innerHTML='<button type="button" class="remove-thread">Remove</button>'+threadFields(null,prefix)+annotationDetails(null,prefix);
  $('extraThreads').append(section);
  section.querySelector('.remove-thread').onclick=()=>{dismissSuggestions();section.remove();$('anotherThread').focus()};
  wire(prefix);
  section.querySelector('input').focus();
 };
}
const keys={get 'Toggle highlights'(){return library.highlightKey||'Alt+Shift+A'},Timeline:'Alt+Shift+T',Undo:'Ctrl+Z',Redo:'Ctrl+Shift+Z',Cut:'Ctrl+X',Copy:'Ctrl+C',Paste:'Ctrl+V','Select all':'Ctrl+A',Find:'Ctrl+F',Bold:'Ctrl+B',Italic:'Ctrl+I',Underline:'Ctrl+U',Link:'Ctrl+K','Word count':'Ctrl+Shift+C'};
const menus={File:['New manuscript','Open manuscript','Make a copy','Delete manuscript',null,'New chapter','Rename chapter','Delete chapter'],View:['Toggle highlights','Timeline'],Edit:['Undo','Redo',null,'Cut','Copy','Paste',null,'Select all',null,'Find','Find and replace'],Insert:['Add annotation','Link','Horizontal line'],Format:['Bold','Italic','Underline','Strike',null,'Bulleted list','Numbered list',null,'Align left','Align center','Align right',null,'Clear formatting'],Tools:['Word count',null,'Customize annotation shortcut','Customize highlight shortcut',null,'Timeline'],Help:['Quick Guide']};
function menuItem(action,menu){
 if(action===null)return '<hr class="menu-separator">';
 let label=action;
 if(action==='Add annotation')label='Annotation';
 if(action==='Timeline'&&menu==='View')label='Overview';
 if(action==='Toggle highlights')label=library.hideHighlights?'Show highlights':'Hide highlights';
 const shortcut=action==='Add annotation'?library.key:keys[action]||'';
 return '<button data-act="'+action+'">'+label+' <small>'+shortcut+'</small></button>'
}
function closeMenus(){document.querySelector('[data-menu=Alignment]').setAttribute('aria-expanded','false');document.querySelectorAll('.popup').forEach(x=>x.remove())}
function chapterAction(action,index){
 const chapter=book.chapters[index];
 if(action==='Rename chapter'){
  modal(action,field('Chapter title','title',chapter.title),v=>{
   if(!v.title.trim()){const input=$('form').elements.title;input.required=true;input.value='';input.reportValidity();return false}
   chapter.title=v.title.trim();
   if(ch===index)$('chapterTitle').value=chapter.title;
   drawChapters();save();if(view==='analysis')renderAnalysisChapter()
  },'Rename');
  return;
 }
 modal(action,'<p>Delete “'+esc(chapter.title)+'” and its passage annotations?</p>',()=>{
  hideUnlinkToast();
  book.chapters.forEach(chapter=>chapterHistory.delete(chapter));
  if(returnPosition?.chapter===chapter)clearReturnPosition();
  book.chapters.splice(index,1);
  book.notes=book.notes.filter(n=>n.c!==index);
  for(const n of book.notes){if(n.c>index)n.c--}
  if(!book.chapters.length)book.chapters.push({title:'Untitled chapter',ops:[{insert:'\n'}]});
  selected=null;
  openChapter(Math.min(ch-(index<ch?1:0),book.chapters.length-1));save();draw()
 },'Delete')
}
$('chapters').addEventListener('contextmenu',e=>{
 const row=e.target.closest('[data-ch]');if(!row)return;
 e.preventDefault();closeMenus();
 const menu=document.createElement('div');menu.className='popup chapter-options';
 for(const action of ['Rename chapter','Delete chapter']){
  const button=document.createElement('button');button.textContent=action.split(' ')[0];
  button.onclick=()=>{closeMenus();chapterAction(action,Number(row.dataset.ch))};
  menu.append(button)
 }
 document.body.append(menu);
 menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-menu.offsetWidth-5))+'px';
 menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight-5))+'px';
 menu.firstChild.focus()
});
q.root.addEventListener('contextmenu',e=>{
 e.preventDefault();closeMenus();
 const anchor=e.target.closest('[data-ids]');
 const selection=q.getSelection()||range;
 const menu=document.createElement('div');
 menu.className='popup editor-context';
 menu.innerHTML=['Cut','Copy','Paste',null,'Add annotation','View annotation'].map(action=>{
  if(!action)return '<hr class="menu-separator">';
  const shortcut=action==='Add annotation'?library.key:action==='View annotation'?'Alt+Click':keys[action];
  return '<button type="button">'+action+' <small>'+esc(shortcut)+'</small></button>'
 }).join('');
 const actions=['Cut','Copy','Paste','Add annotation','View annotation'];
 [...menu.querySelectorAll('button')].forEach((button,index)=>{
  const action=actions[index];
  button.disabled=action==='View annotation'?!anchor:action!=='Paste'&&!selection?.length;
  button.onclick=event=>{
   event.stopPropagation();closeMenus();
   if(action==='View annotation'){renderCards(anchor.dataset.ids.split(' '),anchor);return}
   if(selection){q.setSelection(selection,'silent');range=selection}
   act(action)
  }
 });
 document.body.append(menu);
 menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-menu.offsetWidth-5))+'px';
 menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight-5))+'px';
});
function act(a){
 if(a==='Quick Guide')return openQuickGuide();
 if(a==='Show thread'&&selected)return showThreadInOverview(selected);
 if(a==='Edit thread'&&selected)return editThread(selected);
 if(a==='Rename chapter'||a==='Delete chapter')return chapterAction(a,ch);
 if(a==='Delete manuscript')return modal(a,'<p>Delete “'+esc(book.name)+'”, including its chapters and annotations?</p>',()=>{
  library.books.splice(library.active,1);
  if(!library.books.length)library.books.push({name:'Untitled manuscript',chapters:[{title:'Untitled chapter',ops:[{insert:'\n'}]}],notes:[],characters:[]});
  switchBook(Math.min(library.active,library.books.length-1))
 },'Delete');let r=q.getSelection()||range||{index:0,length:0};
 if(a==='Add annotation'||a==='Edit annotation')return annotation(a.startsWith('Edit'));
 if(a==='Toggle highlights'){library.hideHighlights=!library.hideHighlights;refreshHighlights();save();return} if(a==='Timeline'){
  const panel=$('panel');
  rememberOverviewScroll();
  panel.hidden=!panel.hidden;$('divider').hidden=panel.hidden;
  if(panel.hidden){clearReturnPosition();closeAnalysisChapter()}else restoreOverviewScroll();
  return
 }
 if(a==='Unlink'&&selected)return unlinkAnnotation(selected);
 if(a==='New chapter')return modal(a,field('Title','title'),v=>{book.chapters.push({title:v.title||'Untitled chapter',ops:[{insert:'\n'}]});openChapter(book.chapters.length-1);save();draw()});
 function switchBook(i){
  if(book===library.books[i])return;
  hideUnlinkToast();clearReturnPosition();expandedTableThreads.clear();openRelatedPassages.clear();
  overviewOccurrence=null;overviewThread=null;renderedOverview=null;
  overviewScroll.timeline={top:0,left:0};overviewScroll.table={top:0};overviewScroll.analysis={top:0};resetAnalysis();
  library.active=i;book=library.books[i];selected=null;$('details').innerHTML='';openChapter(0);save();draw()}
 if(a==='New manuscript'||a==='Make a copy')return modal(a,field('Manuscript title','name',a==='Make a copy'?book.name+' (copy)':''),v=>{const b=a==='Make a copy'?structuredClone(book):{notes:[],characters:[],chapters:[{title:'Chapter one',ops:[{insert:'\n'}]}]};b.name=v.name.trim()||'Untitled manuscript';library.books.push(b);switchBook(library.books.length-1)});
 if(a==='Open manuscript')return modal(a,field('Choose manuscript','choice','',library.books.map((b,i)=>(i+1)+'. '+b.name)),v=>switchBook(parseInt(v.choice)-1));
 if(a==='Word count'){
  const total=book.chapters.reduce((sum,c)=>sum+(c.ops.map(op=>typeof op.insert==='string'?op.insert:' ').join('').match(/\S+/g)||[]).length,0);
  $('wordTotal').textContent=total.toLocaleString();
  $('wordChapter').textContent='Chapter '+(ch+1)+' · '+book.chapters[ch].title;
  $('chapterWords').textContent=(q.getText().match(/\S+/g)||[]).length.toLocaleString();
  $('wordBook').textContent=book.name;
  $('wordDialog').showModal();
  return
 }
 if(a==='Customize annotation shortcut'||a==='Customize highlight shortcut'){
  const highlight=a==='Customize highlight shortcut';
  return modal(a,field(highlight?'Shortcut (Alt or Alt+Shift plus a letter)':'Shortcut (Alt plus a letter)','key',highlight?keys['Toggle highlights']:library.key),v=>{
   const value=v.key.replace(/\s/g,'').toUpperCase();
   if(!(highlight?/^ALT\+(SHIFT\+)?[A-Z]$/:/^ALT\+[A-Z]$/).test(value)){alert('Enter a shortcut in the format shown.');return false}
   const combo=value.replace('ALT','Alt').replace('SHIFT','Shift');
   const used=Object.entries(keys).filter(([action])=>!highlight||action!=='Toggle highlights').map(([,key])=>key);
   if(used.includes(combo)||(highlight&&combo===library.key)){alert('This shortcut is already assigned.');return false}
   if(highlight)library.highlightKey=combo;else library.key=combo;
   toolbarHints();save();
  })
 }

 if(a==='Find'||a==='Find and replace')return modal(a,field('Find in manuscript','find')+(a==='Find'?'':field('Replace this match with','replace')),v=>{if(!v.find)return false;for(let k=0;k<=book.chapters.length;k++){const i=(ch+k)%book.chapters.length,t=book.chapters[i].ops.map(o=>typeof o.insert==='string'?o.insert:'\uFFFC').join(''),at=t.toLowerCase().indexOf(v.find.toLowerCase(),k===0?r.index+r.length:0);if(at>=0){if(ch!==i)openChapter(i);if(a!=='Find')q.updateContents(new Delta().retain(at).delete(v.find.length).insert(v.replace),'user');range={index:at,length:a==='Find'?v.find.length:v.replace.length};q.setSelection(range,'silent');q.scrollSelectionIntoView();return}}alert('No matches.');return false});
 q.setSelection(r,'silent');q.focus();
 if(a==='Undo'||a==='Redo')return changeHistory(a.toLowerCase());
 if(['Cut','Copy'].includes(a))return document.execCommand(a.toLowerCase());
 if(a==='Paste')return navigator.clipboard.readText().then(t=>q.updateContents(new Delta().retain(r.index).delete(r.length).insert(t),'user')).catch(()=>alert('Press Ctrl+V to paste.'));
 if(a==='Select all')return q.setSelection(0,q.getLength()-1);
 if(a==='Link')return modal(a,field('URL','url'),v=>q.formatText(r.index,r.length,'link',v.url,'user'));
 if(a==='Horizontal line'){
  q.updateContents(new Delta().retain(r.index).delete(r.length).insert({horizontalRule:true}),'user');
  q.setSelection(r.index+1,0,'user');
  return
 }
 if(a==='Clear formatting')return ['bold','italic','underline','strike','link','header','align','list'].forEach(f=>q.formatText(r.index,r.length,f,false,'user'));
 if(a.includes('list'))return q.format('list',a.startsWith('Bullet')?'bullet':'ordered','user');
 if(a.startsWith('Align'))return q.format('align',a==='Align left'?false:a.split(' ')[1],'user');
 q.format(a.toLowerCase(),!q.getFormat(r)[a.toLowerCase()],'user');updateFormatButtons()
}
$('menus').innerHTML=Object.keys(menus).map(m=>'<div class="menu"><button data-menu="'+m+'">'+m+'</button></div>').join('');
document.addEventListener('mousedown',e=>{if(e.target.closest('.tools button,nav button'))e.preventDefault()});
document.addEventListener('click',e=>{const b=e.target.closest('button');closeMenus();if(b?.dataset.menu==='Alignment'){showAlignment(b);return}if(b?.dataset.menu){b.parentElement.insertAdjacentHTML('beforeend','<div class="popup">'+menus[b.dataset.menu].map(action=>menuItem(action,b.dataset.menu)).join('')+'</div>');return}if(b?.dataset.act){const card=b.closest('[data-note]');if(card)selected=book.notes.find(n=>n.id===card.dataset.note);act(b.dataset.act)}if(b?.dataset.ch!==undefined){openChapter(+b.dataset.ch);$('details').innerHTML=''}if(b?.dataset.id)jump(book.notes.find(n=>n.id===b.dataset.id),Boolean(b.closest('.related-passages')));if(b?.dataset.zoom){changeZoom(b.dataset.zoom==='fit'?1:zoom+Number(b.dataset.zoom)*.5)}const el=e.target.closest('#editor [data-ids]');if(el){if(e.altKey)renderCards(el.dataset.ids.split(' '),el);else closeCards()}});
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.closest('input,textarea,select'))return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){
  e.preventDefault();e.stopPropagation();
  changeHistory(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo');
 }
},true);
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;const key=[e.ctrlKey||e.metaKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.key.toUpperCase()].filter(Boolean).join('+');const a=key===library.key?'Add annotation':Object.keys(keys).find(k=>keys[k]===key);if(['Bold','Italic','Underline'].includes(a)&&q.root.contains(e.target)){queueMicrotask(updateFormatButtons);return}if(e.defaultPrevented)return;if(a&&!['Cut','Copy','Paste','Select all'].includes(a)){e.preventDefault();act(a)}});
$('heading').onchange=e=>{if(range)q.setSelection(range,'silent');q.format('header',Number(e.target.value.at(-1))||false,'user')};
for(const v of ['timeline','table','analysis'])$(v).onclick=()=>{view=v;draw()};
$('type').onchange=$('status').onchange=$('threadSort').onchange=draw;
$('threadSearch').oninput=draw;
$('plot').addEventListener('click',event=>{
 const button=event.target.closest('[data-table-thread]');
 if(!button)return;
 const key=button.dataset.tableThread,expanded=button.getAttribute('aria-expanded')!=='true';
 if(expanded)expandedTableThreads.add(key);else expandedTableThreads.delete(key);
 button.setAttribute('aria-expanded',String(expanded));
 button.lastElementChild.textContent=expanded?'▾':'▸';
 $(button.getAttribute('aria-controls')).hidden=!expanded
});
$('divider').onpointerdown=e=>{e.preventDefault();const bar=e.target;bar.setPointerCapture(e.pointerId);bar.onpointermove=m=>$('panel').style.width=Math.max(260,Math.min(innerWidth*.6,innerWidth-m.clientX))+'px';bar.onpointerup=()=>bar.onpointermove=null};
const categoryDotColors={'Foreshadowing':'#e3c043','Object':'#60addc','Character':'#A47BC7','Plot thread':'#79cd9b','Worldbuilding':'#ef7a74','Uncategorized':'#c0c0c0'};
const typeColors={'Foreshadowing':'#ffe5a6','Object':'#bce2f6','Character':'#e4cef5','Plot thread':'#bde6cc','Worldbuilding':'#ffc3b5'};
const colorLegend=$('colorLegend');
const colorLegendToggle=$('colorLegendToggle');
let legendPinned=false;
function showColorLegend(open){
 const panel=$('colorLegendPanel');
 panel.hidden=!open;
 if(open){
  const anchor=colorLegend.getBoundingClientRect();
  panel.style.left=Math.max(6,Math.min(anchor.left,innerWidth-panel.offsetWidth-6))-anchor.left+'px';
 }
 colorLegendToggle.setAttribute('aria-expanded',String(open));
}
function colorLegendRows(items,colors){
 return items.map(item=>'<li><span class="legend-swatch" aria-hidden="true" style="--swatch:'+(colors[item]||'#eee')+'"></span>'+esc(item)+'</li>').join('')
}
$('legendCategories').innerHTML=colorLegendRows(types,typeColors);
colorLegend.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')showColorLegend(true)});
colorLegend.addEventListener('pointerleave',()=>{if(!legendPinned)showColorLegend(false)});
colorLegendToggle.addEventListener('click',()=>{
 legendPinned=!legendPinned;
 showColorLegend(legendPinned)
});
document.addEventListener('pointerdown',event=>{
 if(!colorLegend.contains(event.target)){legendPinned=false;showColorLegend(false)}
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!$('colorLegendPanel').hidden){legendPinned=false;showColorLegend(false)}
});
function currentAlignment(){
 const selection=q.getSelection()||range;
 return (selection&&q.getFormat(selection).align)||'left';
}
function syncAlignment(){
 document.querySelector('[data-menu=Alignment] .align-icon').dataset.align=currentAlignment();
}
function showAlignment(button){
 const current=currentAlignment();
 button.setAttribute('aria-expanded','true');
 const options=['left','center','right'].map(mode=>`<button data-act="Align ${mode}" aria-label="Align ${mode}" aria-pressed="${mode===current}"><span class="align-icon" data-align="${mode}" aria-hidden="true"></span></button>`);
 button.parentElement.insertAdjacentHTML('beforeend','<div class="popup alignment-options">'+options.join('')+'</div>');
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.querySelector('.popup'))closeMenus();
});
const highlightButton=document.createElement('button');
highlightButton.dataset.act='Toggle highlights';
document.querySelector('.tools').append(highlightButton,colorLegend);
const paint=document.createElement('style');
document.head.append(paint);
function bands(colors){
 if(colors.length===1)return colors[0];
 const stops=colors.map((c,i)=>c+' '+(i*100/colors.length)+'% '+((i+1)*100/colors.length)+'%');
 return 'linear-gradient(to bottom,'+stops.join(',')+')';
}
function refreshHighlights(){
 const rules=[];
 const groups=new Set(book.chapters[ch].ops.map(op=>op.attributes?.anchor).filter(Boolean));
 const notes=new Map(book.notes.map(n=>[n.id,n]));
 for(const ids of groups){
  const members=ids.split(' ').map(id=>notes.get(id)).filter(Boolean);
  if(!members.length)continue;
  const fills=[...new Set(members.map(n=>typeColors[n.type]||'#eee'))];
  const selector='.ql-editor [data-ids="'+CSS.escape(ids)+'"]';
  rules.push(selector+'{background:'+bands(fills)+';border-bottom:0;box-shadow:inset 0 -2px #617068;}');
 }
 paint.textContent=library.hideHighlights?'.ql-editor [data-ids]{background:transparent;border:0;box-shadow:none}':rules.join('\n');
 highlightButton.textContent='Show highlight';
 highlightButton.setAttribute('aria-pressed',String(!library.hideHighlights));
}
const selectorKeys={heading:'Alt+Shift+1',fontFamily:'Alt+Shift+2',fontSize:'Alt+Shift+3',ink:'Alt+Shift+4'};
function toolbarHints(){
 for(const el of document.querySelectorAll('.tools button:not(#colorLegendToggle),.tools select,.tools input')){
  const action=el.dataset.act||el.getAttribute('aria-label');
  const shortcut=action==='Add annotation'?library.key:keys[action]||selectorKeys[el.id];
  el.dataset.hint=el===highlightButton?'Toggle annotation highlights':action==='Timeline'?'Overview':action; el.dataset.shortcut=shortcut||''; el.setAttribute('aria-label',el.dataset.hint);
 }
}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||!e.altKey||!e.shiftKey)return;
 const id=Object.keys(selectorKeys).find(k=>'Digit'+selectorKeys[k].at(-1)===e.code);
 if(id){e.preventDefault();$(id).focus();if($(id).showPicker)$(id).showPicker();else $(id).click()}
});
document.body.append($('details'));
let hoveredPassage=null;
function previewPassage(el){if(el&&!pinned&&!library.hideHighlights)renderCards(el.dataset.ids.split(' '),el,true)}
document.addEventListener('pointerover',e=>{
 hoveredPassage=e.target.closest('#editor [data-ids]');
 if(e.altKey&&hoveredPassage)previewPassage(hoveredPassage);
 else if(!pinned)closeCards();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Alt'&&hoveredPassage&&!document.querySelector('dialog[open]')){e.preventDefault();previewPassage(hoveredPassage)}
 if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closeCards();
});
document.addEventListener('keyup',e=>{if(e.key==='Alt'&&!pinned)closeCards()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#details,#editor [data-ids],[data-id],dialog'))closeCards()});
window.addEventListener('blur',()=>{if(!pinned)closeCards()});
document.addEventListener('scroll',()=>{if(cardAnchor)placeCards()},true);
window.addEventListener('resize',()=>{if(cardAnchor)placeCards()});
toolbarHints();
openChapter(0);draw();save();

function toolbarFormat(name,value){
 if(range)q.setSelection(range,'silent');
 q.format(name,value,'user');
}
$('fontFamily').onchange=e=>toolbarFormat('font',{'Georgia':false,'Sans serif':'serif','Monospace':'monospace'}[e.target.value]);
$('fontSize').onchange=e=>toolbarFormat('size',e.target.value==='Normal'?false:e.target.value.toLowerCase());
$('ink').onchange=e=>toolbarFormat('color',e.target.value);



const hint=document.createElement('div');
hint.id='toolbarHint';hint.setAttribute('role','tooltip');hint.hidden=true;
document.body.append(hint);
const toolbar=document.querySelector('.tools');
let hintTarget, hintTimer;
function closeHint(){
 clearTimeout(hintTimer);hint.hidden=true;
 hintTarget?.removeAttribute('aria-describedby');hintTarget=null;
}
function placeHint(){
  const rect=hintTarget.getBoundingClientRect();
  hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,rect.left+(rect.width-hint.offsetWidth)/2))+'px';
  const top=rect.bottom+hint.offsetHeight+13<=innerHeight?rect.bottom+7:rect.top-hint.offsetHeight-7;
  hint.style.top=Math.max(6,top)+'px';
}
function openHint(e){
 const target=e.target.closest('[data-hint]');
 if(!target||target===hintTarget)return;
 closeHint();hintTarget=target;
 hintTimer=setTimeout(()=>{
  if(!target.isConnected){closeHint();return}
  hint.innerHTML='<span>'+esc(target.dataset.hint)+'</span>'+(target.dataset.shortcut?'<kbd>'+esc(target.dataset.shortcut)+'</kbd>':'');
  hint.hidden=false;target.setAttribute('aria-describedby',hint.id);
  placeHint();
 },220);
}
for(const region of [toolbar,$('plot')]){
 region.addEventListener('pointerover',openHint);
 region.addEventListener('focusin',openHint);
 for(const type of ['pointerout','focusout'])region.addEventListener(type,event=>{
  if(hintTarget&&!hintTarget.contains(event.relatedTarget))closeHint()
 });
 region.addEventListener('pointerdown',closeHint);
}
document.addEventListener('scroll',()=>{
 if(!hintTarget)return;
 if(!hintTarget.matches(':hover,:focus-visible'))closeHint();
 else if(!hint.hidden)placeHint()
},true);
new MutationObserver(()=>{if(hintTarget&&!hintTarget.isConnected)closeHint()}).observe($('plot'),{childList:true,subtree:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHint()});
const grip=$('outlineResize');
function widthLimit(){return Math.max(125,Math.min(420,innerWidth*.42))}
function outlineWidth(width){
 const actual=Math.round(Math.max(125,Math.min(widthLimit(),width)));
 $('outline').style.width=actual+'px';
 grip.setAttribute('aria-valuemin','125');grip.setAttribute('aria-valuemax',Math.floor(widthLimit()));grip.setAttribute('aria-valuenow',actual);
 return actual;
}
function showOutline(show,focus=false){
 $('outline').hidden=grip.hidden=!show;$('expandOutline').hidden=show;
 if(focus)(show?$('collapseOutline'):$('expandOutline')).focus();
}
$('collapseOutline').onclick=()=>{library.outlineHidden=true;showOutline(false,true);save()};
$('expandOutline').onclick=()=>{library.outlineHidden=false;showOutline(true,true);save()};
grip.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();grip.setPointerCapture(e.pointerId);
 const start=e.clientX,width=$('outline').offsetWidth;
 grip.onpointermove=m=>{library.outlineWidth=outlineWidth(width+m.clientX-start)};
};
grip.onlostpointercapture=()=>{grip.onpointermove=null;save()};
grip.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();library.outlineWidth=outlineWidth($('outline').offsetWidth+(e.key==='ArrowLeft'?-12:12));save();
};
function restoreWidth(){outlineWidth(library.outlineWidth||(innerWidth<=800?125:195))}
restoreWidth();showOutline(!library.outlineHidden);
window.addEventListener('resize',()=>{closeHint();restoreWidth()});



$('plot').addEventListener('scroll',event=>{
 if(event.target.id==='timeScroll')$('plot').querySelector('.axis-header').scrollLeft=event.target.scrollLeft
},true);
function changeZoom(next,offset){
 const scroller=$('timeScroll');if(!scroller)return;
 const pointer=offset??scroller.clientWidth/2;
 const axis=$('plot').querySelector('.axis');
 const position=(pointer+scroller.scrollLeft-axis.offsetLeft)/Math.max(1,axis.offsetWidth);
 zoom=Math.max(1,Math.min(8,next));draw();
 const updatedAxis=$('plot').querySelector('.axis');
 $('timeScroll').scrollLeft=position*updatedAxis.offsetWidth+updatedAxis.offsetLeft-pointer;
}
$('plot').addEventListener('wheel',e=>{
 const scroller=$('timeScroll');
 if(!e.ctrlKey||!scroller)return;
 e.preventDefault();
 changeZoom(zoom*Math.exp(-Math.sign(e.deltaY)*0.16),e.clientX-scroller.getBoundingClientRect().left);
},{passive:false});

const suggestions=document.createElement('div');
suggestions.className='folio-suggestions';suggestions.id='folioOptions';suggestions.setAttribute('role','listbox');
let suggestionInput=null,activeSuggestion=-1;
function setSuggestionExpanded(input,expanded){
 const value=String(expanded);
 input.setAttribute('aria-expanded',value);
 input.closest('.thread-picker')?.querySelector('button').setAttribute('aria-expanded',value)
}
function dismissSuggestions(){
 if(suggestionInput){setSuggestionExpanded(suggestionInput,false);suggestionInput.removeAttribute('aria-activedescendant')}
 suggestionInput=null;activeSuggestion=-1;suggestions.remove();
}
function showSuggestions(input,showAll=false){
 dismissSuggestions();
 const source=$(input.dataset.list);
 if(!source)return;
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',suggestions.id);
 const query=showAll?'':input.value.trim().toLowerCase(),threads=source.id==='threadNames';
 const matches=[...source.options].filter(o=>o.value.toLowerCase().includes(query));
 setSuggestionExpanded(input,threads||matches.length>0);
 if(!threads&&!matches.length)return;
 suggestionInput=input;suggestions.replaceChildren();
 function addOption(parent,option){
  const row=document.createElement('div');
  row.id='folioOption'+suggestions.querySelectorAll('[role=option]').length;
  row.setAttribute('role','option');
  row.dataset.value=option.value;
  row.textContent=option.value;
  if(option.dataset.type){
   row.dataset.type=option.dataset.type;
   row.classList.add('thread-suggestion');
   const dot=document.createElement('span');dot.className='category-dot';
   dot.style.background=categoryDotColors[option.dataset.type]||categoryDotColors.Uncategorized;dot.setAttribute('aria-hidden','true');
   const name=document.createElement('span');name.className='suggestion-name';name.textContent=option.value;
   const type=document.createElement('small');type.textContent=option.dataset.type;
   row.replaceChildren(dot,name,type)
  }
  parent.append(row)
 }
 function addGroup(label,options){
  if(!options.length)return;
  const group=document.createElement('div');group.setAttribute('role','group');group.setAttribute('aria-label',label);
  const title=document.createElement('div');title.className='suggestion-heading';title.textContent=label;
  group.append(title);suggestions.append(group);
  options.forEach(option=>addOption(group,option))
 }
 if(threads){
  const recent=(book.recentThreads||[]).map(key=>matches.find(o=>threadKey({name:o.value,type:o.dataset.type})===key)).filter(Boolean);
  if(recent.length){
   addGroup('Recently used',recent);
   addGroup('Other threads',matches.filter(option=>!recent.includes(option)));
  }else matches.forEach(option=>addOption(suggestions,option));
  const create=document.createElement('option');create.value='+ Create new thread';
  addOption(suggestions,create);
  suggestions.lastElementChild.classList.add('create-thread');
 }else matches.forEach(option=>addOption(suggestions,option));
 (input.closest('dialog')||document.body).append(suggestions);
 const rect=input.getBoundingClientRect();suggestions.style.width=rect.width+'px';suggestions.style.left=rect.left+'px';
 suggestions.style.top=(rect.bottom+suggestions.offsetHeight+4<=innerHeight?rect.bottom+3:Math.max(4,rect.top-suggestions.offsetHeight-3))+'px';
}
function acceptSuggestion(row){
 const input=suggestionInput;if(!input||!row)return;
 const create=row.classList.contains('create-thread');
 const exact=Array.from($('threadNames')?.options||[]).some(o=>o.value.toLowerCase()===input.value.trim().toLowerCase());
 if(create){if(exact)input.value='';delete input.dataset.threadType;input.dataset.creatingThread='true'}
 else{
  input.value=row.dataset.value;
  if(row.dataset.type)input.dataset.threadType=row.dataset.type;
 }
 input.dispatchEvent(new Event('input',{bubbles:true}));
 dismissSuggestions();if(create)input.focus()

}
document.addEventListener('click',e=>{
 const toggle=e.target.closest('.thread-picker-toggle');
 if(toggle){
  const input=toggle.closest('.thread-picker').querySelector('input');
  const expanded=suggestionInput===input;
  input.focus();
  if(expanded)dismissSuggestions();else{delete input.dataset.creatingThread;showSuggestions(input,true)}
  return
 }
 if(e.target.matches('input[data-list]')){
  delete e.target.dataset.creatingThread;
  showSuggestions(e.target)
 }
});
document.addEventListener('input',e=>{
 if(e.target.matches('input[data-list]')&&!e.target.dataset.creatingThread)showSuggestions(e.target)
});
suggestions.onpointerdown=e=>{const row=e.target.closest('[role=option]');if(row){e.preventDefault();acceptSuggestion(row)}};
document.addEventListener('focusout',e=>{if(e.target===suggestionInput)dismissSuggestions()});
document.addEventListener('keydown',e=>{
 if(!e.target.matches('input[data-list]'))return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  if(!suggestionInput)showSuggestions(e.target);
  if(!suggestionInput)return;
  e.preventDefault();const rows=[...suggestions.querySelectorAll('[role=option]')];
  activeSuggestion=(activeSuggestion+(e.key==='ArrowDown'?1:-1)+(activeSuggestion<0&&e.key==='ArrowUp'?1:0)+rows.length)%rows.length;
  rows.forEach((row,i)=>row.setAttribute('aria-selected',String(i===activeSuggestion)));
  const row=rows[activeSuggestion];suggestionInput.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'})
 }else if(e.key==='Enter'&&suggestionInput&&activeSuggestion>=0){e.preventDefault();acceptSuggestion(suggestions.querySelectorAll('[role=option]')[activeSuggestion])}
 else if(e.key==='Escape'&&suggestionInput){e.preventDefault();e.stopPropagation();dismissSuggestions()}
});
document.addEventListener('pointerdown',e=>{
 const toggle=e.target.closest('.thread-picker-toggle');
 if(toggle)e.preventDefault();
 if(!suggestionInput||e.target===suggestionInput||suggestions.contains(e.target))return;
 if(toggle?.closest('.thread-picker')===suggestionInput.closest('.thread-picker')&&toggle)return;
 dismissSuggestions()
});
$('modal').addEventListener('cancel',e=>{
 if(suggestionInput){e.preventDefault();dismissSuggestions()}
});
$('modal').addEventListener('close',dismissSuggestions);
$('details').addEventListener('toggle',event=>{
 const section=event.target;
 if(!section.isConnected||!section.matches('.related-passages'))return;
 const id=section.closest('[data-note]').dataset.note;
 if(section.open)openRelatedPassages.add(id);else openRelatedPassages.delete(id);
 if(cardAnchor)placeCards()
},true);
connectAnalysis();

// Remember refreshes separately from the user's preference for future visits.
function openQuickGuide(){
 sessionStorage.setItem('folio-guide-seen','1');
 $('guideShortcut').textContent=library.key;
 $('skipGuide').checked=library.skipQuickGuide??true;
 $('quickGuide').showModal();
}
$('quickGuide').addEventListener('close',()=>{
 library.skipQuickGuide=$('skipGuide').checked;
 save();
});
if(!library.skipQuickGuide&&!sessionStorage.getItem('folio-guide-seen')){
 openQuickGuide();
}
