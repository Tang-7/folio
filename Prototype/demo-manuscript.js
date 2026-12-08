function createPresentationManuscript(){
 const threads={
  watch:['Broken watch','Object'],
  toll:['River’s toll','Worldbuilding'],
  photo:['Missing photograph','Foreshadowing'],
  hatch:['Locked compartment','Plot thread'],
  keeper:['Ferryman’s identity','Character'],
  umbrella:['Red umbrella','Object'],
  bell:['Silent bell','Foreshadowing'],
  atlas:['Salt atlas','Plot thread'],
  coat:['Black coat','Object'],
  mara:['Mara Vale','Character'],
  guild:['Tidekeepers’ Guild','Worldbuilding'],
  signature:['Erased signature','Uncategorized'],
  stair:['East stair','Plot thread']
 };
 const chapters=[
  ['The last ferry',
   ['By the time Mara Vale reached the landing, the tide had swallowed the lowest step. She had promised her brother Elias she would be home before the harbor clock struck midnight.',['mara','Mention','Mara Vale']],
   ['The ferryman kept winding a brass watch. It ticked twice, then the second hand moved backward.',['watch','Setup','the second hand moved backward','The backward tick establishes the watch as an instrument rather than an ordinary heirloom.','','High']],
   ['“The river keeps a minute from every crossing,” he told her. “Some people learn to spend those minutes twice.”',['toll','Setup','The river keeps a minute from every crossing']],
   ['On the far bank a woman folded a red umbrella and vanished into the reeds. The rain was falling hard enough to hide her footsteps.',['umbrella','Setup','a red umbrella']]],
  ['A room above the quay',
   ['Elias had left the window open. On the mantel stood an empty frame. Its glass held the pale rectangle of a photograph that someone had removed.',['photo','Setup','a photograph that someone had removed']],
   ['A black coat was hung to dry beside the stove. Elias said the ferryman had lent it to him on an earlier crossing.',['coat','Mention','A black coat']],
   ['The Tidekeepers’ Guild had once sealed its correspondence with a tide mark, seven uneven strokes across a circle. Mara recognized the stamp on the back of the frame.',['guild','Mention','The Tidekeepers’ Guild']],
   ['Under the stamp was half a signature. Someone had scraped away the ending and taken a sliver of the paper with it.',['signature','Setup','half a signature']]],
  ['Beneath the deck',
   ['In daylight the ferryman let her inspect his boat. Beneath the bench, Mara found a brass latch with no keyhole and a hatch that would not lift.',['hatch','Setup','a brass latch with no keyhole']],
   ['She held the watch near the latch. It clicked twice, and the latch twitched without opening.',['watch','Callback','clicked twice, and the latch twitched','The watch responds to the lock before Mara knows how to open it.'],['hatch','Callback','the latch twitched without opening','The latch reacts to the same two beats.']],
   ['The station’s public map still showed an east stair beneath the quay. The ferryman insisted it had been bricked up before Mara was born.',['stair','Setup','an east stair']],
   ['A minute disappeared between the harbor clock and the watch. This time Mara wrote it down.']],
  ['The rain ledger',
   ['The woman with the red umbrella returned at noon. She set it on a dry shelf and signed the crossings ledger without giving her name.',['umbrella','Callback','the red umbrella']],
   ['Her signature stopped at the same torn half-letter Mara had seen behind the frame. Elias turned the page before she could read more.',['signature','Callback','the same torn half-letter']],
   ['Above them hung the flood bell. It did not ring when the water reached the warning mark, though Mara could see the rope moving.',['bell','Setup','did not ring when the water reached the warning mark','The silent warning leaves the cause of the high tide open.','12–13','High']],
   ['A Tidekeepers’ Guild seal was stamped into the ledger’s cover.']],
  ['The missing minute',
   ['Mara unpicked the watch case with a hairpin. A ring inside caught each minute the river took and held it until the crown was turned. The backward tick was the ring winding under tension.',['watch','Payoff','The backward tick was the ring winding under tension','Explains the backward tick planted during the first crossing.']],
   ['She turned the crown and watched the harbor clock repeat a minute. A ferry already halfway across the river returned to the dock without ever turning.',['toll','Payoff','the harbor clock repeat a minute']],
   ['By releasing the minute at the second click, she opened the hatch. Inside lay a single waxed envelope, dry even though the boards were wet.',['hatch','Payoff','she opened the hatch']],
   ['Mara slipped the envelope inside her shirt and hid the watch before anyone saw.']],
  ['Faces in the envelope',
   ['The envelope contained the photograph from Elias’s room. Its torn upper corner fit the shred caught beneath the old frame.'],
   ['It showed the ferryman standing beside Mara’s mother at a guild ceremony. He looked exactly as he had the night before, though the photograph was thirty years old.',['photo','Callback','the photograph was thirty years old'],['keeper','Setup','He looked exactly as he had the night before, though the photograph was thirty years old','The unchanged face raises the question of the ferryman’s identity.','12–14','High']],
   ['The tide-mark seal was visible on a banner behind them.',['guild','Mention','The tide-mark seal']],
   ['The ferryman wore the same black coat now drying upstairs. Mara recognized a clumsy repair at the cuff.',['coat','Mention','the same black coat']]],
  ['The east stair',
   ['Elias took Mara through a door beneath the fish market and down the stair that the map had promised. The bricks the ferryman had described were stacked loose against the landing.',['stair','Payoff','down the stair that the map had promised']],
   ['Beneath the landing, a shelf held a salt-crusted ledger labeled Atlas. Most of its pages were blank, but the index listed harbors no one had visited in decades.',['atlas','Setup','a salt-crusted ledger labeled Atlas','The Atlas promises a map to the other harbors.','14']],
   ['Down here she could hear the flood bell vibrating in the wall without making a sound.',['bell','Callback','the flood bell vibrating in the wall without making a sound']],
   ['The stair ended at a small dry room. Elias lit a lamp and said he had been coming here since spring.']],
  ['A name behind the flood',
   ['Elias finally admitted he had taken the photograph to keep their mother’s face out of the public notice case. He had hidden it in the ferry compartment because Mara would recognize it if she ever found it.',['photo','Payoff','he had taken the photograph']],
   ['He said their mother had called the ferryman by a different name. When Mara asked him to repeat it, he looked down at the table.',['keeper','Callback','called the ferryman by a different name']],
   ['The woman’s red umbrella waited outside the stair door, though neither of them had heard anyone come down.'],
   ['The atlas’s first blank page began to show a shoreline as the lamp warmed it.',['atlas','Callback','began to show a shoreline']]],
  ['The second tick',
   ['Once the watch had released its last minute, Mara expected silence. Instead it ticked forward, then gave a sharp third click that made every lantern along the quay turn blue.',['watch','Setup','a sharp third click that made every lantern along the quay turn blue','The mystery of the backward tick is resolved. The third click opens a second setup for the same thread.','','High']],
   ['She remembered the river’s stored minute and checked both clocks. Neither had moved.',['toll','Callback','the river’s stored minute']],
   ['Mara marked the time beside the old crossing record so she could watch for it on another night.']],
  ['A light without a keeper',
   ['At the harbor mouth, a blue lantern answered the watch with three flashes. No keeper had been assigned to that light since winter.',['watch','Callback','a blue lantern answered the watch with three flashes']],
   ['A black coat hung from the ladder, the repaired cuff folded over a rung.'],
   ['In the lantern log, the same half-letter stopped just before the place where a watchkeeper’s name ought to have been.',['signature','Callback','the same half-letter']],
   ['A guild repair slip listed the lamp glass as blue and the replacement date as tomorrow.',['guild','Mention','A guild repair slip']]],
  ['The other shore',
   ['At the next third click, Mara opened the watch above the lantern lens. A tiny blue shutter answered the glass. Together they revealed a passage across the mud that was visible only at low tide.',['watch','Payoff','A tiny blue shutter answered the glass','Resolves the second setup while leaving the original payoff visible.']],
   ['The atlas showed the same passage but drew it past the edge of the page, into water the harbor maps left blank.',['atlas','Callback','drew it past the edge of the page']],
   ['From the opposite shore she saw the red umbrella open once in the dark, then fold.',['umbrella','Callback','the red umbrella open once']]],
  ['When the tide turns',
   ['Mara followed the bell rope to the waterline. Someone had replaced its clapper with a block of salt. By sunset there would be nothing left to examine.',['bell','Callback','replaced its clapper with a block of salt']],
   ['The ferryman was waiting at the landing. He said he would tell her his name once she understood what her mother had asked him to keep.',['keeper','Callback','he would tell her his name']],
   ['Elias brought the black coat down and hung it on the ferry rail to dry.',['coat','Mention','the black coat']]],
  ['The harbor at dawn',
   ['At dawn the salt block was gone. The bell swung freely and still did not ring. Mara wrote down the time and left the cause unresolved.',['bell','Callback','still did not ring']],
   ['The light brought an unfamiliar coast into view on the atlas. She set it under a weight, away from the open window.',['atlas','Callback','an unfamiliar coast']],
   ['Mara Vale unlocked the landing gate for the first ferry. From the water came two ordinary clicks, then the sound of a rope drawn tight.',['mara','Mention','Mara Vale']]]
 ];
 const manuscript={name:'The Tidemaker — Presentation Demo',chapters:[],notes:[],characters:[],exampleId:'tidemaker-presentation-v1',presentationVersion:2};
 for(const [c,[title,...passages]] of chapters.entries()){
  const ops=[];
  for(const [text,...annotations] of passages){
   const ranges=annotations.map(([key,role,phrase,purpose='',plan='',importance='Normal'])=>{
    const start=text.indexOf(phrase);
    if(start<0||text.indexOf(phrase,start+1)>=0)throw new Error('Ambiguous demo annotation: '+phrase);
    const [name,type]=threads[key],id=uid();
    manuscript.notes.push({id,c,name,type,role,purpose,plan,importance});
    return {id,start,end:start+phrase.length}
   });
   const boundaries=[...new Set([0,text.length,...ranges.flatMap(({start,end})=>[start,end])])].sort((a,b)=>a-b);
   for(let i=0;i<boundaries.length-1;i++){
    const start=boundaries[i],end=boundaries[i+1];
    const ids=ranges.filter(range=>range.start<=start&&range.end>=end).map(range=>range.id);
    const insert=text.slice(start,end);
    ops.push(ids.length?{insert,attributes:{anchor:ids.join(' ')}}:{insert})
   }
   ops.push({insert:'\n'});
  }
  manuscript.chapters.push({title,ops})
 }
 return manuscript
}


function installPresentationManuscript(library){
 if(library.presentationDemoUpdated)return;
 const index=library.books.findIndex(book=>book.exampleId==='tidemaker-presentation-v1');
 if(index<0){
  if(!library.hasPresentationDemo)library.books.push(createPresentationManuscript());
 }else{
  const previous=library.books[index];
  if(previous.presentationVersion!==2){
   const revised=createPresentationManuscript();
   if(isOriginalPresentationManuscript(previous))library.books[index]=revised;
   else{
    revised.name+=' (Focused)';
    library.books.push(revised)
   }
  }
 }
 library.hasPresentationDemo=true;
 library.presentationDemoUpdated=true
}

function isOriginalPresentationManuscript(book){
 if(book.name!=='The Tidemaker — Presentation Demo'||book.characters?.length)return false;
 if(book.chapters.some(chapter=>chapter.ops.some(op=>Object.keys(op.attributes||{}).some(key=>key!=='anchor'))))return false;
 const ids=new Map(book.notes.map((note,index)=>[note.id,index]));
 const chapters=book.chapters.map(chapter=>[chapter.title,chapter.ops.map(op=>[
  op.insert,op.attributes?.anchor?.split(' ').map(id=>ids.get(id))||[]
 ])]);
 const notes=book.notes.map(note=>[note.c,note.name,note.type,note.role,note.purpose,note.plan,note.importance]);
 // Identify the untouched first demo without relying on its randomly generated IDs.
 let fingerprint=2166136261;
 for(const character of JSON.stringify([chapters,notes])){
  fingerprint=Math.imul(fingerprint^character.codePointAt(0),16777619);
 }
 return (fingerprint>>>0)===1469313312
}

function simplifyDemoThreadNames(library){
 if(library.presentationNamesUpdated)return;
 const names=new Map([
 ['The river’s toll','River’s toll'],
 ['The locked compartment','Locked compartment'],
 ['The ferryman’s identity','Ferryman’s identity'],
 ['The silent bell','Silent bell'],
 ['The salt atlas','Salt atlas'],
 ['The Tidekeepers’ Guild','Tidekeepers’ Guild'],
 ['The erased signature','Erased signature'],
 ['The east stair','East stair']
 ]);
 for(const book of library.books.filter(book=>book.exampleId==='tidemaker-presentation-v1')){
  const existing=new Set(book.notes.map(note=>JSON.stringify([note.type,note.name])));
  const renamedKeys=new Map();
  for(const note of book.notes){
   const name=names.get(note.name);
   if(!name)continue;
   const newKey=JSON.stringify([note.type,name]);
   if(existing.has(newKey))continue;
   renamedKeys.set(JSON.stringify([note.type,note.name]),newKey);
   note.name=name;
  }
  if(book.recentThreads)book.recentThreads=book.recentThreads.map(key=>renamedKeys.get(key)||key);
 }
 library.presentationNamesUpdated=true
}
