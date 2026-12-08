const analysisRoleColors={Setup:'#285d4e',Callback:'#518672',Payoff:'#9bc4a5',Mention:'#d6bbc1'};
const analysis = {chapter:null, group:'total', zoom:1, fit:false, left:0, data:null};

let analysisTrigger=null;
function positionAnalysisChapter(){
 const detail=$('analysisChapter');
 if(detail.hidden)return;
 const panel=$('panel').getBoundingClientRect();
 const editor=document.querySelector('.editor-pane').getBoundingClientRect();
 const gap=8,width=300;
 const beside=panel.left-editor.left>=width+gap*2;
 detail.style.width=(beside?width:Math.max(0,panel.width-gap*2))+'px';
 detail.style.left=(beside?panel.left-width-gap:panel.left+gap)+'px';
 detail.style.top=beside?(panel.top+gap)+'px':'auto';
 detail.style.bottom=beside?'auto':(innerHeight-panel.bottom+gap)+'px';
 detail.style.maxHeight=Math.max(0,Math.min(panel.height-gap*2,beside?innerHeight:innerHeight*.48))+'px'
}
function closeAnalysisChapter(restoreFocus=false){
 const detail=$('analysisChapter');
 const restore=restoreFocus&&detail.contains(document.activeElement);
 detail.hidden=true;
 if(restore){
  const trigger=analysisTrigger?.isConnected?analysisTrigger:$('plot').querySelector('[data-analysis-chapter="'+selectedAnalysisChapter()+'"]');
  trigger?.focus({preventScroll:true})
 }
}
function resetAnalysis(){
 closeAnalysisChapter();analysisTrigger=null;
 Object.assign(analysis,{chapter:null,group:'total',zoom:1,fit:false,left:0,data:null})
}

function analyzeManuscript(threads){
 const chapters=book.chapters.map(()=>({
  annotations:0,threads:new Set(),categories:{},roles:{},active:0
 }));
 const named=threads.filter(thread=>thread.name&&thread.live.length);
 for(const thread of threads){
  for(const note of thread.live){
   const chapter=chapters[note.c];
   const category=types.includes(note.type)?note.type:'Uncategorized';
   const noteRoles=note.role.split(' + ');
   chapter.annotations++;
   chapter.categories[category]=(chapter.categories[category]||0)+1;
   for(const role of noteRoles)chapter.roles[role]=(chapter.roles[role]||0)+1;
   if(thread.name)chapter.threads.add(thread.key);
  }
  thread.model.chapterStates.forEach((resolution,index)=>{
   if(resolution==='Unresolved')chapters[index].active++;
  });
 }
 return {
  chapters,
  summary:[
   ['Story threads',named.length],
   ['Annotations',chapters.reduce((total,chapter)=>total+chapter.annotations,0)],
   ['Resolved',named.filter(thread=>thread.model.resolution==='Resolved').length],
   ['Unresolved',named.filter(thread=>thread.model.resolution==='Unresolved').length],
   ['Planned',named.filter(thread=>thread.model.planning==='Planned').length],
   ['Mention-only',named.filter(thread=>thread.model.mentionOnly).length]
  ]
 }
}

function analysisLegend(entries){
 return '<ul class="analysis-legend">'+entries.map(([label,color])=>
  '<li><span aria-hidden="true" style="background:'+color+'"></span>'+esc(label)+'</li>').join('')+'</ul>'
}

function selectedAnalysisChapter(){
 const index=book.chapters.indexOf(analysis.chapter);
 return index<0?ch:index
}

function analysisChart(label,description,ticks,columns){
 const selected=selectedAnalysisChapter();
 return '<div class="analysis-chart" role="group" aria-label="'+esc(label)+'">'+
  '<div class="analysis-y-axis" aria-hidden="true">'+ticks.map(tick=>'<span>'+tick+'</span>').join('')+'</div>'+
  '<div class="analysis-chart-scroll"><div class="analysis-track">'+columns.map(({content,value},index)=>{
   const name='Chapter '+(index+1)+' · '+value;
   return '<button type="button" class="analysis-column'+(index===ch?' reading-chapter':'')+
    '" data-analysis-chapter="'+index+'" aria-label="'+esc(name)+'" aria-pressed="'+(index===selected)+
    '" data-hint="'+esc(name)+'"><span class="analysis-measure" aria-hidden="true">'+content+
    '</span><span class="analysis-chapter-label" aria-hidden="true">'+(index+1)+'</span></button>'
  }).join('')+'</div></div></div><p class="analysis-axis-label">Chapter</p>'+description
}

function countScale(peak){
 const step=Math.max(1,Math.ceil(peak/4));
 return {max:step*4,ticks:[4,3,2,1,0].map(value=>value*step)}
}

function distributionChart(chapters){
 const mode=analysis.group;
 const categories=mode==='category';
 const stacked=mode!=='total';
 const labels=categories?types:roles;
 const colors=categories?categoryDotColors:analysisRoleColors;
 const series=chapters.map(chapter=>{
  if(!stacked)return [{count:chapter.annotations,color:'#518672'}];
  const counts=categories?chapter.categories:chapter.roles;
  return labels.map(label=>({label,count:counts[label]||0,color:colors[label]||'#eee'}))
 });
 const totals=series.map(column=>column.reduce((sum,entry)=>sum+entry.count,0));
 const scale=countScale(Math.max(...totals));
 const columns=series.map((column,index)=>{
  const segments=column.filter(entry=>entry.count);
  const breakdown=segments.map(entry=>entry.label+' '+entry.count).join(', ');
  const unit=mode==='role'?'role occurrences':'annotations';
  return {content:'<span class="analysis-stack">'+segments.map(entry=>
   '<span style="height:'+(100*entry.count/scale.max)+'%;background:'+entry.color+'"></span>').join('')+'</span>',
   value:totals[index]+' '+unit+(stacked&&breakdown?' ('+breakdown+')':'')}
 });
 const legend=stacked?analysisLegend(labels.map(label=>[label,colors[label]||'#eee'])):'';
 const note=mode==='role'?'<p class="analysis-note">Role occurrences may exceed annotation counts. One annotation can have multiple roles.</p>':'';
 return analysisChart('Annotation distribution',legend+note,scale.ticks,columns)
}

function activeThreadsChart(chapters){
 const scale=countScale(Math.max(...chapters.map(chapter=>chapter.active)));
 const columns=chapters.map((chapter,index)=>{
  const height=100*chapter.active/scale.max;
  const next=100*(chapters[index+1]?.active??chapter.active)/scale.max;
  const connector=height!==next?
   '<span class="analysis-step-edge" style="bottom:'+Math.min(height,next)+'%;height:'+Math.abs(height-next)+'%"></span>':'';
  return {content:'<span class="analysis-step" style="height:'+height+'%"></span>'+connector,
   value:chapter.active+' active unresolved threads'}
 });
 return analysisChart('Active Unresolved Threads','',scale.ticks,columns)
}

function setupPayoffChart(chapters){
 const peak=Math.max(1,...chapters.flatMap(chapter=>[chapter.roles.Setup||0,chapter.roles.Payoff||0]));
 const columns=chapters.map(chapter=>{
  const setup=chapter.roles.Setup||0,payoff=chapter.roles.Payoff||0;
  return {content:'<span class="analysis-zero"></span><span class="analysis-diverge setup" style="height:'+
   50*setup/peak+'%"></span><span class="analysis-diverge payoff" style="height:'+50*payoff/peak+
   '%"></span>', value:setup+' setups, '+payoff+' payoffs'}
 });
 const legend=analysisLegend([['Setups',analysisRoleColors.Setup],['Payoffs',analysisRoleColors.Payoff]]);
 return '<div class="analysis-diverging">'+analysisChart('Setups and Payoffs',legend,[peak,0,peak],columns)+'</div>'
}

function analysisCounts(labels,counts){
 return '<dl class="analysis-breakdown">'+labels.map(label=>
  '<div><dt>'+esc(label)+'</dt><dd>'+((counts[label]||0).toLocaleString())+'</dd></div>').join('')+'</dl>'
}

function renderAnalysisChapter(){
 const detail=$('analysisChapterContent');
 if($('analysisChapter').hidden||!analysis.data)return;
 const index=selectedAnalysisChapter(),chapter=book.chapters[index],stats=analysis.data.chapters[index];
 if(!stats)return;
 const words=(chapter.ops.map(op=>typeof op.insert==='string'?op.insert:' ').join('').match(/\S+/g)||[]).length;
 detail.innerHTML='<h3 id="analysisChapterHeading">Chapter '+String(index+1).padStart(2,'0')+'</h3><p class="analysis-chapter-title">'+
  esc(chapter.title)+'</p><ul class="analysis-chapter-totals"><li>'+words.toLocaleString()+' words</li><li>'+
  stats.annotations.toLocaleString()+' annotations</li><li>'+stats.threads.size.toLocaleString()+
  ' distinct story threads</li></ul><div class="analysis-breakdowns"><div><h4>Category</h4>'+
  analysisCounts(types,stats.categories)+'</div><div><h4>Role occurrences</h4>'+
  analysisCounts(roles,stats.roles)+'</div></div><p>Unresolved threads at chapter <strong>'+
  stats.active.toLocaleString()+'</strong></p><div class="analysis-actions"><button type="button" data-analysis-action="open">Open chapter '+
  (index+1)+'</button><button type="button" data-analysis-action="timeline">View in Timeline</button></div>';
}

function renderAnalysis(threads){
 analysis.data=analyzeManuscript(threads);
 const {chapters,summary}=analysis.data;
 $('plot').innerHTML='<div class="analysis-view"><section><h3>Manuscript Summary</h3><dl class="analysis-summary">'+
  summary.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value.toLocaleString()+'</dd></div>').join('')+
  '</dl></section><section><div class="analysis-section-title"><h3>Annotation Distribution</h3>'+
  '<div class="analysis-zoom" aria-label="Chart zoom"><button type="button" data-analysis-zoom="out" aria-label="Zoom charts out">−</button>'+
  '<button type="button" data-analysis-zoom="in" aria-label="Zoom charts in">+</button><button type="button" data-analysis-zoom="fit">Fit</button></div></div>'+
  '<label class="analysis-group">Group by <select id="analysisGroup"><option value="total">Total</option>'+
  '<option value="category">Category</option><option value="role">Role</option></select></label>'+
  '<div id="analysisDistribution">'+distributionChart(chapters)+'</div></section>'+
  '<section><h3>Active Unresolved Threads</h3><p class="analysis-chart-caption">Number of story threads with an unresolved setup at the end of each chapter.</p>'+activeThreadsChart(chapters)+'</section>'+
  '<section><h3>Setups and Payoffs</h3>'+setupPayoffChart(chapters)+'</section></div>';
 $('analysisGroup').value=analysis.group;
 updateAnalysisWidths();
 renderAnalysisChapter()
}

function updateAnalysisReadingChapter(){
 if(view!=='analysis')return;
 const selected=selectedAnalysisChapter();
 for(const button of $('plot').querySelectorAll('[data-analysis-chapter]')){
  const index=Number(button.dataset.analysisChapter);
  button.classList.toggle('reading-chapter',index===ch);
  button.setAttribute('aria-pressed',String(index===selected));
 }
 if(!analysis.chapter)renderAnalysisChapter()
}

function updateAnalysisWidths(){
 const overview=$('plot').querySelector('.analysis-view');
 if(!overview)return;
 overview.style.setProperty('--analysis-percent',analysis.zoom*100+'%');
 overview.style.setProperty('--analysis-min',analysis.fit?'0px':analysis.data.chapters.length*30*analysis.zoom+'px');
 const track=overview.querySelector('.analysis-track');
 const separation=Math.max(1,Math.ceil(25/(track.clientWidth/analysis.data.chapters.length)));
 for(const label of overview.querySelectorAll('.analysis-chapter-label')){
  const index=Number(label.parentElement.dataset.analysisChapter);
  label.classList.toggle('sparse-label',index%separation!==0);
 }
}

function rememberAnalysisScroll(){
 const scroller=$('plot').querySelector('.analysis-chart-scroll');
 if(scroller)analysis.left=scroller.scrollLeft
}

function restoreAnalysisScroll(){
 for(const scroller of $('plot').querySelectorAll('.analysis-chart-scroll')){
  if(Math.abs(scroller.scrollLeft-analysis.left)>.5)scroller.scrollLeft=analysis.left
 }
}

function zoomAnalysis(amount,source,pointer){
 const scroller=source||$('plot').querySelector('.analysis-chart-scroll');
 if(!scroller)return;
 const offset=pointer??scroller.clientWidth/2;
 const position=(scroller.scrollLeft+offset)/Math.max(1,scroller.scrollWidth);
 if(amount==='fit'){analysis.fit=true;analysis.zoom=1}
 else analysis.zoom=Math.min(8,Math.max(1,analysis.zoom*amount));
 updateAnalysisWidths();
 analysis.left=Math.max(0,Math.min(scroller.scrollWidth-scroller.clientWidth,position*scroller.scrollWidth-offset));
 restoreAnalysisScroll()
}

function connectAnalysis(){
 const plot=$('plot');
 plot.addEventListener('change',event=>{
  if(event.target.id!=='analysisGroup')return;
  analysis.group=event.target.value;
  $('analysisDistribution').innerHTML=distributionChart(analysis.data.chapters);
  updateAnalysisWidths();
  restoreAnalysisScroll()
 });
 plot.addEventListener('click',event=>{
  const target=event.target.closest('button');
  if(!target||view!=='analysis')return;
  if(target.dataset.analysisChapter!==undefined){
   analysisTrigger=target;
   analysis.chapter=book.chapters[Number(target.dataset.analysisChapter)];
   updateAnalysisReadingChapter();
   $('analysisChapter').hidden=false;
   renderAnalysisChapter();
   positionAnalysisChapter();
  }
  if(target.dataset.analysisZoom)zoomAnalysis({in:1.5,out:1/1.5,fit:'fit'}[target.dataset.analysisZoom]);
 });
 $('closeAnalysisChapter').onclick=()=>closeAnalysisChapter(true);
 $('analysisChapter').addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.analysisAction;
  if(!action)return;
  const chapter=selectedAnalysisChapter();
  closeAnalysisChapter();
  if(action==='open')openChapter(chapter);
  if(action==='timeline')viewAnalysisChapterInTimeline(chapter)
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('analysisChapter').hidden&&!document.querySelector('dialog[open]'))closeAnalysisChapter(true)
 });
 plot.addEventListener('scroll',event=>{
  if(view!=='analysis'||!event.target.classList.contains('analysis-chart-scroll'))return;
  // Copies may also emit scroll. Ignore notifications already synchronized.
  if(Math.abs(analysis.left-event.target.scrollLeft)<.5)return;
  analysis.left=event.target.scrollLeft;
  restoreAnalysisScroll();
 },true);
 plot.addEventListener('wheel',event=>{
  const scroller=event.target.closest('.analysis-chart-scroll');
  if(view!=='analysis'||!scroller||!event.ctrlKey||!event.deltaY)return;
  event.preventDefault();
  zoomAnalysis(event.deltaY<0?1.15:1/1.15,scroller,event.clientX-scroller.getBoundingClientRect().left);
 },{passive:false});
 const resize=new ResizeObserver(()=>{
  if(view!=='analysis')return;
  updateAnalysisWidths();
  restoreAnalysisScroll();
  positionAnalysisChapter();
 });
 resize.observe($('panel'));
 resize.observe(document.querySelector('.editor-pane'));
 window.addEventListener('resize',positionAnalysisChapter);
}

function viewAnalysisChapterInTimeline(index){
 view='timeline';draw();
 const axis=$('plot').querySelector('.axis'), scroller=$('timeScroll');
 const extent=Number(axis.dataset.extent),position=chapterPosition(index,extent);
 let tick=[...axis.children].find(element=>Number(element.textContent)===index+1);
 if(!tick){
  tick=document.createElement('span');tick.textContent=index+1;
  tick.style.left=position+'%';axis.append(tick)
 }
 tick.tabIndex=-1;
 tick.setAttribute('aria-label','Chapter '+(index+1));
 scroller.scrollLeft=axis.offsetLeft+axis.offsetWidth*position/100-scroller.clientWidth/2;
 $('plot').querySelector('.axis-header').scrollLeft=scroller.scrollLeft;
 axis.closest('.axis-header').scrollIntoView({block:'nearest',inline:'nearest'});
 tick.focus({preventScroll:true})
}

