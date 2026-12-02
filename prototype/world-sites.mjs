// The fixed geometry is in metres. Props and landmarks use centres; collision rects use top-left corners.
function prop(kind, x, y, w, h, label) {
  return {kind,x,y,w,h,...(label ? {label} : {})};
}
function mark(x,y,label) { return {x,y,label}; }
function enemy(kind,x,y) { return {kind,x,y}; }
function point(zone,x,y,label) { return {zone:zone.id,x,y,label}; }
function sector(id,name,theme,exterior,w,h,walls,props,landmarks,enemies=[]) {
  return {id,name,theme,exterior,w,h,walls,props,landmarks,enemies,portals:[]};
}

// Fill the complement of hand-drawn rooms and passages with solid hull.
// Equal wall spans in consecutive horizontal bands become a single rectangle.
function inside(id,name,theme,w,h,floors,props,landmarks,enemies=[],obstacles=[]) {
  const xs = [...new Set([0,w,...floors.flatMap(([x,,width])=>[x,x+width])])].sort((a,b)=>a-b);
  const ys = [...new Set([0,h,...floors.flatMap(([,y,,height])=>[y,y+height])])].sort((a,b)=>a-b);
  const walls=[];
  let previous = new Map();
  for (let row=0;row<ys.length-1;row++) {
    const y=ys[row], height=ys[row+1]-y, next=new Map();
    let start=null;
    for (let column=0;column<xs.length;column++) {
      const x=xs[column];
      const solid=column<xs.length-1 && !floors.some(([left,top,width,depth])=>
        x>=left && x<left+width && y>=top && y<top+depth);
      if (solid && start===null) start=x;
      if (!solid && start!==null) {
        const key=start+'/'+x;
        const rect=previous.get(key);
        if (rect) rect[3]+=height;
        else walls.push([start,y,x-start,height]);
        next.set(key,rect??walls[walls.length-1]);
        start=null;
      }
    }
    previous=next;
  }
  return sector(id,name,theme,false,w,h,[...walls,...obstacles],props,landmarks,enemies);
}

// x/y mark the doorway, dx/dy place the arriving Marine inside the receiving space.
function link(first, a, second, b, there=second.name, back=first.name) {
  first.portals.push({x:a[0],y:a[1],to:second.id,exitX:b[0]+b[2],exitY:b[1]+b[3],label:there});
  second.portals.push({x:b[0],y:b[1],to:first.id,exitX:a[0]+a[2],exitY:a[1]+a[3],label:back});
}

// FIORINA 161 · The coast climbs from the EEV's tidal flats to the prison weathertrap.
const coast=sector('fury-coast','Plage et carrière','tundra',true,410,230,[
  [0,0,26,230],[26,0,17,88],[26,167,28,63],[43,0,30,38],[54,199,38,31],
  [151,0,42,42],[181,37,33,17],[154,172,30,58],[243,105,34,23],
  [278,0,27,33],[317,190,45,40],[339,49,22,19],[374,63,36,35],[367,130,43,47],
],[
  prop('water',13,115,26,230),prop('water',34,44,17,88),prop('water',40,198,28,63),
  prop('water',58,19,30,38),prop('water',73,215,38,31),
  prop('road',189,94,270,8),prop('road',326,108,116,7),prop('road',285,94,7,72),
  prop('rock',170,22,42,42),prop('rock',195,45,33,17),prop('rock',169,201,30,58),
  prop('rock',260,116,34,23),prop('rock',291,16,27,32),prop('rock',339,210,45,40),
  prop('pod',63,102,6,3,'Capsule EEV'),prop('beacon',74,108,1.2,1.2),
  prop('pipe',222,78,70,2),prop('pipe',290,59,56,2),prop('tank',350,58,20,17),
  prop('roof',392,80,36,35),prop('roof',389,153,43,47),prop('landingPad',330,145,26,26),
],[mark(60,114,'Épave de l’EEV'),mark(192,84,'Piste des derricks'),mark(351,116,'Porte de la prison')],[
  enemy('warrior',199,87),enemy('hugger',318,107),
]);
const yard=sector('fury-yard','Cour de la raffinerie','prison',true,115,83,[
  [9,8,31,18],[9,49,25,25],[71,6,33,26],[84,51,20,23],[49,21,6,6],[49,56,6,6],
],[
  prop('roof',24.5,17,31,18),prop('roof',21.5,61.5,25,25),prop('roof',87.5,19,33,26),
  prop('roof',94,62.5,20,23),prop('tank',52,24,6,6),prop('tank',52,59,6,6),
  prop('pipe',57,10,28,1.3),prop('grate',58,42,18,7),prop('crate',76,45,4,2),
],[mark(19,41,'Sas météo'),mark(79,36,'Quartier des détenus'),mark(80,66,'Vers la fonderie')]);
const ward=inside('fury-ward','Pénitencier et infirmerie','prison',58,40,[
  [2,16,9,8],[10,18,35,4],[14,4,11,11],[19,14,3,4],
  [12,26,17,11],[17,22,3,5],[34,5,19,11],[38,15,3,4],
  [39,24,16,11],[42,21,3,4],[27,7,7,3],[24,7,3,3],
],[
  prop('grate',6,20,4,4),prop('bed',37,8,2,3),prop('bed',49,9,2,3),
  prop('console',50,13,2,1),prop('table',20,31,5,2),prop('table',25,34,4,2),
  prop('bunk',16,8,2,3),prop('bunk',22,8,2,3),prop('console',48,29,3,1),
],[mark(6,18,'Décontamination'),mark(18,10,'Dortoir'),mark(43,10,'Infirmerie de Clemens'),
  mark(17,29,'Réfectoire'),mark(44,31,'Communications')]);
const foundry=inside('fury-foundry','Fonderie de plomb','industrial',76,46,[
  [2,17,11,11],[11,20,17,5],[20,4,6,36],[22,6,30,5],[51,6,5,31],
  [23,34,32,5],[29,17,20,12],[24,21,8,3],[47,21,10,3],
  [56,17,17,15],[62,9,8,9],[56,11,9,3],
],[
  prop('rail',38,8.5,24,1.3),prop('rail',39,36.5,25,1.3),
  prop('furnace',38,23,7,6),prop('pipe',22.5,29,1,6),prop('pipe',53,29,1,5),
  prop('console',66,13,2,.9),prop('tank',68,27,4,4),
],[mark(7,24,'Entrée des galeries'),mark(40,21,'Moule à plomb'),
  mark(66,15,'Commande du piston')],[enemy('warrior',35,35)]);
link(coast,[367,111,-4,0],yard,[4,40,3,0],'Cour · sas météo','Piste des derricks');
link(yard,[86,35,0,3],ward,[4,20,3,0],'Décontamination et infirmerie','Cour de la raffinerie');
link(yard,[80,65,-3,0],foundry,[4,22,3,0],'Galeries de la fonderie','Cour de service');
link(ward,[52,30,-3,0],foundry,[24,36,4,0],'Escalier de maintenance','Escalier des communications');
const fury = {
  id:'fury161',name:'Fiorina 161',description:'Remontez de l’EEV à l’infirmerie, puis rejoignez le moule à plomb. Le M577 est affecté à cet exercice de reconnaissance.',
  start:point(coast,86,101),zones:[coast,yard,ward,foundry],
  vehicles:[{kind:'apc',...point(coast,89,104),heading:0}],
  objectives:[point(coast,69,103,'Relever la balise de l’EEV'),point(ward,47,12,'Récupérer le registre de Clemens'),point(foundry,66,13,'Contrôler le pupitre du piston')],
  extraction:point(coast,330,145,'Rejoindre l’aire de relève'),
};

// PLANET 4 · One exterior spans the lake, grain and dead forest; the plaza is a separate exterior.
const valley=sector('p4-valley','Vallée du lac','planet',true,560,360,[
  [0,0,110,68],[0,68,76,47],[0,115,41,48],[110,0,62,38],[172,0,36,19],
  [145,156,36,28],[189,173,44,26],[294,84,36,36],[316,48,47,29],
  [352,238,34,35],[372,261,67,42],[427,99,19,82],[477,97,33,58],
  [460,162,36,20],[0,301,131,59],[518,247,42,46],
],[
  prop('water',55,34,110,68),prop('water',38,91.5,76,47),prop('water',20.5,139,41,48),
  prop('water',141,19,62,38),prop('water',190,9.5,36,19),
  prop('landingPad',90,136,20,20),prop('wheat',168,99,91,37),prop('wheat',211,128,85,18),
  prop('rock',163,170,36,28),prop('rock',211,186,44,26),prop('rock',312,102,36,36),
  prop('rock',340,62,47,29),prop('rock',369,255,34,35),prop('rock',405,282,67,42),
  prop('derelict',462,136,97,102),prop('road',483,218,83,5),
  ...[[257,88],[268,101],[281,73],[286,109],[277,145],[252,143],[325,188],[335,169],
    [351,181],[368,198],[386,185],[394,164],[409,176],[400,199],[295,211],[315,225],
    [301,241],[331,247],[360,221],[186,212],[192,224],[204,217],[225,229],[235,221]
  ].map(([x,y],i)=>prop('tree',x,y,5+i%4,5+i%4)),
],[mark(89,153,'Rive du lac'),mark(177,123,'Blés cultivés'),mark(319,184,'Bois mort'),
  mark(454,195,'Épave du Juggernaut'),mark(519,221,'Route de la cité')],[enemy('hugger',308,187),enemy('warrior',488,207)]);
const city=sector('p4-city','Place de la cité des Ingénieurs','planet',true,148,120,[
  [5,8,33,30],[6,54,28,19],[10,90,34,23],[47,4,18,18],[87,5,53,22],[98,41,39,40],
  [105,92,35,19],[53,93,31,21],[58,44,5,6],[58,68,5,6],[80,44,5,6],[80,68,5,6],
],[
  ...[[21.5,23,33,30],[20,63.5,28,19],[27,101.5,34,23],[56,13,18,18],
      [113.5,16,53,22],[117.5,61,39,40],[122.5,101.5,35,19],[68.5,103.5,31,21]]
    .map(([x,y,w,h])=>prop('ruin',x,y,w,h)),
  prop('road',65,60,59,6),prop('road',71,57,5,70),
  ...[[60.5,47],[60.5,71],[82.5,47],[82.5,71]].map(([x,y])=>prop('statue',x,y,5,6)),
],[mark(19,44,'Porte de la cité'),mark(71,62,'Place des Ingénieurs'),mark(93,58,'Parvis de la cathédrale')]);
const lab=inside('p4-cathedral','Cathédrale et laboratoire de David','planet',73,52,[
  [2,23,11,7],[12,16,32,22],[17,10,8,6],[29,10,9,6],[44,23,11,6],
  [53,11,17,28],[47,4,17,8],[57,10,3,4],[53,36,9,13],[33,36,4,11],[35,44,22,4],
],[
  ...[[17,21],[17,33],[27,21],[27,33],[38,21],[38,33]].map(([x,y])=>prop('statue',x,y,2,2)),
  prop('table',61,23,6,2),prop('table',65,31,5,2),prop('bed',52,8,3,2),prop('egg',57,41,1.4,1.4),
],[mark(24,28,'Nef'),mark(63,18,'Études de David'),mark(55,7,'Quartiers'),mark(56,45,'Salle basse')],[enemy('hugger',57,37)]);
// The pastoral valley gives way to stone paving in the city and cathedral.
city.surface='basalt';
lab.surface='basalt';
const wreck=inside('p4-wreck','Juggernaut échoué','derelict',56,43,[
  [4,28,8,11],[9,29,14,5],[17,18,6,13],[19,16,14,6],[29,7,6,12],
  [31,4,14,10],[40,12,6,11],[36,20,9,6],[24,23,13,4],[21,25,6,9],
],[
  prop('pilot',38,8,4,4),prop('rib',20,25,4,2),prop('rib',26,19,2,4),
  prop('rib',32,15,4,2),prop('rib',41,17,3,2),
],[mark(9,33,'Brèche dans la coque'),mark(37,8,'Passerelle')]);
link(valley,[519,218,-4,0],city,[6,44,4,0],'Entrer dans la cité','Vallée du lac');
link(valley,[453,186,0,4],wreck,[7,36,0,-3],'Brèche du Juggernaut','Bois mort');
link(city,[94,61,-3,0],lab,[5,26,3,0],'Entrer dans la cathédrale','Place des Ingénieurs');
const planet = {
  id:'planet4',name:'Planète 4',description:'Explorez la vallée des blés, l’épave et la cité des Ingénieurs. Le Cheyenne sert à une mission d’entraînement inspirée de Covenant.',
  start:point(valley,95,141),zones:[valley,city,wreck,lab],
  vehicles:[{kind:'dropship',...point(valley,99,148),heading:0}],
  objectives:[point(valley,174,117,'Consigner la parcelle de blé'),point(wreck,38,8,'Relever le signal de l’épave'),point(lab,61,24,'Retrouver les dessins de David')],
  extraction:point(valley,90,136,'Regagner la rive du lac'),
};

// USCSS NOSTROMO · habitation and bridge above the maintenance and machinery decks.
const deckA=inside('nostromo-a','Pont A · Habitation et passerelle','ship',76,52,[
  [2,18,11,16],[12,24,17,4],[25,15,18,18],[41,22,17,4],[55,13,15,20],
  [58,8,9,7],[58,31,9,9],[29,6,10,10],[32,31,3,13],[34,39,19,7],
  [46,29,4,11],[46,24,4,5],[17,10,10,6],[19,14,3,11],
],[
  ...[[5,21],[8,21],[11,21],[5,29],[8,29],[11,29],[8,25]].map(([x,y])=>prop('cryopod',x,y,1.3,2.6)),
  prop('table',33,24,7,2.5),prop('console',34,9,4,1.5),
  prop('bed',40,42,3,1.6),prop('table',47,42,2.5,1.3),
  ...[[58,18],[62,16],[66,18],[59,24],[65,24],[60,29],[64,29]]
    .map(([x,y])=>prop('console',x,y,1.8,1.1)),
],[mark(8,30,'Hypersommeil'),mark(33,23,'Carré de l’équipage'),mark(34,9,'Cuisine'),
  mark(44,42,'Infirmerie'),mark(61,21,'Passerelle'),mark(20,13,'Annexe informatique')]);
const deckB=inside('nostromo-b','Pont B · Maintenance','industrial',72,44,[
  [4,3,9,8],[8,10,4,22],[8,29,29,4],[18,10,21,10],[18,19,4,12],
  [36,12,5,26],[36,34,25,4],[57,13,4,24],[44,9,21,9],[39,12,7,4],
  [52,22,17,7],[27,23,11,4],
],[
  prop('pipe',9.5,19,1,12),prop('grate',28,15,12,5),prop('tank',60,12,4,4),
  prop('crate',65,25,3,2),prop('console',33,25,1.7,1),prop('grate',48,36,9,2),
],[mark(8,6,'Échelle du pont A'),mark(28,15,'Atelier'),mark(56,24,'Réserve'),
  mark(50,36,'Descente machines')],[enemy('warrior',49,36)]);
const deckC=inside('nostromo-c','Pont C · Machines et train d’atterrissage','industrial',80,50,[
  [3,6,10,8],[10,9,17,4],[24,4,24,13],[29,15,4,14],[11,26,46,5],
  [11,29,5,10],[11,37,46,4],[52,16,5,24],[46,8,22,5],[62,8,7,14],
  [55,18,20,15],[67,31,5,13],[61,39,11,6],
],[
  prop('generator',28,10,5,6),prop('generator',43,10,5,6),prop('pipe',25,38.5,14,1),
  prop('tank',59,24,4,5),prop('tank',68,24,4,5),prop('console',64,42,2.5,1),
],[mark(8,10,'Échelle du pont B'),mark(35,10,'Machines'),mark(65,23,'Puits du train'),
  mark(65,42,'Sas de la navette')],[enemy('hugger',46,28)]);
const narcissus=inside('nostromo-shuttle','Narcissus · Navette de secours','ship',31,20,[
  [2,8,6,6],[7,6,8,10],[13,4,12,13],[24,7,5,7],
],[prop('bed',16,7,2,4),prop('bed',19,7,2,4),prop('console',26,10,2.5,2),
  prop('crate',10,13,2,1.5)],[mark(11,10,'Sas'),mark(24,9,'Poste de pilotage')]);
link(deckA,[49,39,0,3],deckB,[7,6,3,0],'Échelle vers le pont B','Échelle vers le pont A');
link(deckB,[51,36,-3,0],deckC,[7,10,3,0],'Descendre aux machines','Remonter en maintenance');
link(deckC,[65,42,3,0],narcissus,[4,10,3,0],'Entrer dans le Narcissus','Rentrer sur le Nostromo');
const nostromo = {
  id:'nostromo',name:'USCSS Nostromo',description:'Du réveil sur le pont A au sas du Narcissus, traversez les trois ponts du remorqueur. Exercice à pied en espace confiné.',
  start:point(deckA,8,26),zones:[deckA,deckB,deckC,narcissus],vehicles:[],
  objectives:[point(deckA,62,23,'Lire le journal de la passerelle'),point(deckB,33,25,'Rétablir la liaison de maintenance'),point(deckC,35,10,'Isoler le relais des machines')],
  extraction:point(narcissus,25,10,'Embarquer sur le Narcissus'),
};

// SEVASTOPOL · the shared Towerlink hub allows either branch to be visited first.
const transit=inside('sev-transit','SciMed · Station Towerlink','ship',75,48,[
  [3,8,48,8],[5,32,47,8],[13,15,4,18],[39,14,5,20],[24,18,19,11],
  [41,20,23,5],[57,9,14,14],[59,24,10,14],[53,33,11,5],[50,33,5,4],
],[
  prop('rail',26,10,43,1.4),prop('rail',27,37,44,1.4),
  prop('table',30,23,4,1),prop('console',64,15,2,.8),prop('console',64,34,2,.8),
  prop('beacon',41.5,29,1.2,1.2),
],[mark(9,13,'Towerlink'),mark(30,23,'Salle d’attente'),mark(63,17,'Ascenseur médical'),
  mark(63,32,'Ascenseur Seegson')]);
const hospital=inside('sev-med','San Cristobal · Soins primaires','medical',84,54,[
  [3,20,12,12],[12,24,61,4],[22,10,4,32],[20,7,31,6],[47,12,4,26],
  [21,39,32,5],[51,37,5,7],[53,33,21,6],[62,10,14,15],[70,25,4,12],
  [28,15,11,6],[31,19,3,6],[31,27,3,6],[28,32,12,5],[59,42,16,9],[62,38,4,6],
],[
  prop('console',9,24,3,1.2),prop('bed',34,17,3,1.6),prop('bed',36,34,3,1.6),
  prop('table',68,16,3.5,1.6),prop('console',73,12,2,.8),prop('bed',68,47,3,1.5),
],[mark(8,26,'Accueil'),mark(33,17,'Soins'),mark(68,15,'Bloc opératoire'),
  mark(66,47,'Morgue')],[enemy('warrior',55,25)]);
const synthetics=inside('sev-synth','Seegson Synthetics · Production','industrial',86,52,[
  [3,20,12,12],[12,23,16,5],[22,7,8,34],[26,7,38,5],[59,9,5,31],
  [27,36,35,5],[31,16,24,15],[27,21,7,4],[52,22,10,4],[63,16,18,16],
  [70,30,5,14],[63,40,12,6],[52,39,4,7],[53,43,13,3],
],[
  ...[[36,19],[42,19],[49,19],[36,28],[42,28],[49,28]].map(([x,y])=>prop('tank',x,y,2.7,2.7)),
  prop('pipe',44,9,23,.9),prop('pipe',45,38,23,.9),prop('console',70,24,3,1.5),
  prop('crate',76,20,3,2),prop('crate',76,27,3,2),prop('console',67,43,2.5,1),
],[mark(12,25,'Accès de service'),mark(43,23,'Usine de fluide synthétique'),mark(72,22,'Stock de composants'),
  mark(68,43,'Administration')],[enemy('hugger',60,32)]);
link(transit,[65,15,-3,0],hospital,[6,25,3,0],'Monter à San Cristobal','Revenir au Towerlink');
link(transit,[65,33,-3,0],synthetics,[6,25,3,0],'Ascenseur vers Seegson','Revenir au Towerlink');
const sevastopol = {
  id:'sevastopol',name:'Sévastopol · Tour SciMed',description:'Depuis le Towerlink, explorez deux ailes de la station. Récupérez les transmissions de San Cristobal et de l’usine Seegson avant le retour au quai.',
  start:point(transit,10,13),zones:[transit,hospital,synthetics],vehicles:[],
  objectives:[point(hospital,70,16,'Copier le dossier du bloc opératoire'),point(synthetics,68,43,'Récupérer le registre de production')],
  extraction:point(transit,10,34,'Rejoindre le Towerlink'),
};

export const otherWorlds = [fury,planet,nostromo,sevastopol];
