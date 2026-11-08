export type Stage = 'title'|'judgment'|'sentence'|'lesson'|'road'|'discovery'|'antler'|'plea'|'promise'|'ghost'|'home'|'ending';
export interface Line {speaker:string;text:string;kind:"narration"|"speech"|"action"}
export interface StoryBeat {title:string;chapter:string;location:string;lines:Line[]}
const line=(speaker:string,text:string):Line=>({speaker,text,kind:"narration"});
const speech=(speaker:string,text:string):Line=>({speaker,text,kind:"speech"});
const hill='NORTH OF WINTERFELL', wood='THE WOLFSWOOD', home='WINTERFELL';
export const STORY:Record<Stage,StoryBeat>={
 title:{title:'The Wolves of Winterfell',chapter:'CHAPTER I · BRAN',location:hill,lines:[]},
 judgment:{title:'The king’s justice',chapter:'I · THE SENTENCE',location:hill,lines:[
  line('Bran','Summer snow lies on the hills. At seven, Bran has come to watch his father deliver the king’s justice for the first time.'),
  line('The deserter','The prisoner is Gared, the surviving ranger from beyond the Wall. Bound before the stump, he looks older than the fear in his eyes.'),
  speech('Eddard Stark','You abandoned your sworn place in the Night’s Watch. Under the king’s law, that desertion carries a sentence of death.'),
 ]},
 sentence:{title:'The man who judges',chapter:'I · THE SENTENCE',location:hill,lines:[
  line('The hillside','Ned steps forward with Ice. Robb, Jon and Theon stand with the household men. Jon reminds Bran to keep his eyes open.'),
  line('Bran','Ice rises, then falls. Gared’s flight ends on a hill far south of the terrors he escaped. Bran does not look away.'),
 ]},
 lesson:{title:'A father’s lesson',chapter:'I · THE SENTENCE',location:hill,lines:[
  line('Bran','Afterward, Bran asks his father whether someone who is afraid can still be brave.'),
  speech('Eddard Stark','Courage matters when there is fear. And a judgment that takes a life must remain the judge’s own burden to carry.'),
 ]},
 road:{title:'The road home',chapter:'II · THE RETURN',location:'ON THE WAY TO WINTERFELL',lines:[
  line('The road','The party sets out for Winterfell. Robb and Jon go ahead; Bran follows with his father through the pale northern woods.'),
 ]},
 discovery:{title:'Something in the snow',chapter:'III · THE DIREWOLF',location:wood,lines:[
  line('Robb','By the bridge, Robb calls them off the road. Something enormous lies on the bank.'),
  line('Bran','A dead direwolf lies in the summer snow. Five small pups press against her belly, alive but helpless.'),
 ]},
 antler:{title:'Wolf and stag',chapter:'III · THE DIREWOLF',location:wood,lines:[
  line('The roadside','Ned studies the shattered stag’s antler lodged in her throat. The men fall quiet at the sight of the wolf and the stag together.'),
 ]},
 plea:{title:'Five pups, five children',chapter:'IV · THE PROMISE',location:wood,lines:[
  line('Theon Greyjoy','They cannot feed themselves. Theon steps closer, but Bran draws the little gray pup protectively toward him.'),
  speech('Jon Snow','There are five pups, and you have five children. The direwolf is your house’s sign. Let the children keep them.'),
  line('Bran','Bran understands what Jon has left out: himself. He looks to his father and asks that the pups be spared.'),
 ]},
 promise:{title:'A life in their care',chapter:'IV · THE PROMISE',location:wood,lines:[
  speech('Eddard Stark','If you take them, their care is yours. You will feed them, train them, and answer for what they do.'),
  line('The roadside','The boys gather the five pups for the journey home. Three will go to the children waiting at Winterfell.'),
 ]},
 ghost:{title:'One apart',chapter:'V · THE PACK',location:wood,lines:[
  line('Jon Snow','As they turn to leave, Jon stops. Away from the others is a sixth pup: white as snow, with red eyes already open.'),
  line('Jon Snow','Jon lifts the silent white pup. This one is his. He will call him Ghost.'),
 ]},
 home:{title:'Six children, six wolves',chapter:'V · THE PACK',location:home,lines:[
  line('Winterfell','Back at Winterfell, the household gathers. The rescued pups are brought into shelter, and the children meet their charges.'),
  line('Robb','Robb receives the gray male who will be known as Grey Wind.'),
  line('Sansa','Sansa cradles the gentlest-looking gray pup: Lady.'),
  line('Arya','Arya takes the little she-wolf she will name Nymeria.'),
  line('Bran','Bran keeps the pup he protected on the roadside. For now, he has no name. Summer comes later.'),
  line('Rickon','The smallest Stark receives the black pup who will be called Shaggydog.'),
  line('Jon Snow','Jon stands with Ghost, the silent sixth. There is a wolf for every child.'),
 ]},
 ending:{title:'The pack comes home',chapter:'CHAPTER I COMPLETE',location:home,lines:[]},
};
export const PAIRINGS=[{child:'Robb',wolf:'Grey Wind',id:'grey_wind'},{child:'Sansa',wolf:'Lady',id:'lady'},{child:'Arya',wolf:'Nymeria',id:'nymeria'},{child:'Bran',wolf:'Unnamed (later Summer)',id:'summer'},{child:'Rickon',wolf:'Shaggydog',id:'shaggydog'},{child:'Jon',wolf:'Ghost',id:'ghost'}] as const;
