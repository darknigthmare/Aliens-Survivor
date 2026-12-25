// All coordinates are metres. Source anchors and interpolated geography are documented in HADLEY_WORLD.md.
const mark = (x, y, label) => ({x, y, label});
const point = (zone, x, y, label) => ({zone, x, y, label});
const enemy = (x, y, kind = "warrior") => ({x, y, kind});
const prop = (kind, x, y, w, h, label) => ({kind, x, y, w, h, ...(label ? {label} : {})});

function room(id, name, theme, w, h) {
  return {id, name, theme, exterior:false, w, h, walls:[
    [0, 0, w, 0.65], [0, h-0.65, w, 0.65], [0, 0, 0.65, h], [w-0.65, 0, 0.65, h]
  ], props:[], portals:[], landmarks:[], enemies:[]};
}

function link(a, ax, ay, b, bx, by, intoB, intoA) {
  a.portals.push({x:ax, y:ay, to:b.id, exitX:bx, exitY:by, label:intoB});
  b.portals.push({x:bx, y:by, to:a.id, exitX:ax, exitY:ay, label:intoA});
}

function solid(zone, kind, x, y, w, h, label) {
  zone.walls.push([x-w/2, y-h/2, w, h]);
  zone.props.push(prop(kind,x,y,w,h,label));
}

// Dividers stop at openings; no invisible passage through a decorative door.
function barrier(zone, vertical, position, start, end, openings, width = 0.68) {
  let from = start;
  for (const [middle, clear] of [...openings, [end, 0]]) {
    const to = middle - clear/2;
    if (to > from) zone.walls.push(vertical ? [position,from,width,to-from] : [from,position,to-from,width]);
    from = middle + clear/2;
  }
}

function blockPlan(id, name, theme, w, h, decks) {
  const z = room(id,name,theme,w,h);
  const hallX = w/2, hallHalf = 2.8, depth = (h-2) / decks.length;
  const entrances = decks.map((_,i) => [1+(i+0.5)*depth,3]);
  barrier(z,true,hallX-hallHalf,1,h-1,entrances);
  barrier(z,true,hallX+hallHalf,1,h-1,entrances);
  decks.forEach(([left,right],i) => {
    z.landmarks.push(mark(w*.25,1+(i+.49)*depth,left),mark(w*.75,1+(i+.49)*depth,right));
    if (i) {
      barrier(z,false,1+i*depth,1,hallX-hallHalf,[[w*.25,2.4]]);
      barrier(z,false,1+i*depth,hallX+hallHalf,w-1,[[w*.75,2.4]]);
    }
  });
  return z;
}

const surface = {id:"lv426",name:"LV-426 · colonie et toundra",theme:"tundra",surface:"wetScree",exterior:true,
  w:4000,h:3100,walls:[],props:[],portals:[],landmarks:[],enemies:[]};

// Free League external plan, sheet 1, viewed at 1,500 px high: 50 m for c. 106 px.
// Block B is the local survey origin. The south road follows the arrow to the processor.
const metresPerPixel = 50/106;
function survey(px, py) {
  return [Math.round(1200+(px-776)*metresPerPixel),Math.round(680+(py-960)*metresPerPixel)];
}
function measuredFootprint(zone, kind, l, t, r, b, label) {
  const [x0,y0]=survey(l,t),[x1,y1]=survey(r,b);
  solid(zone,kind,(x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0,label);
}
function topographicMark(px,py,name) {
  const [x,y]=survey(px,py);
  surface.landmarks.push(mark(x,y,name));
}

const colonyBuildings = [
  [714,635,837,789,"A · logements"], [714,880,837,1033,"B · commandement"],
  [500,877,659,1030,"C · bureaux"], [845,982,1084,1107,"D · familles"],
  [701,1041,850,1244,"E · contrôle et laboratoires"], [595,1043,669,1099,"Casino de Tannen"],
  [621,757,663,797,"Bar de Billy"], [744,801,833,865,"Bureau de poste"],
  [345,606,444,627,"Contrôle du trafic"], [210,633,254,663,"Tour de liaison"],
  [578,750,604,808,"Châteaux d’eau"], [327,860,386,922,"Stockage ouest"],
  [991,916,1050,975,"Services est"]
];
for (const [l,t,r,b,label] of colonyBuildings) {
  measuredFootprint(surface,"roof",l,t,r,b,label);
  // Keep the surveyed solid rectangle and map identity; replace only its art.
  if(label==="Tour de liaison")surface.props.at(-1).artSubject="prop_hadley_uplink";
}
const [padX,padY] = survey(335,453);
const [blockBX,blockBY] = survey(776,960);
const apX=blockBX, apY=blockBY+2000;

// Roads and hardstand sit below structures. The southern vehicle route skirts the east of the blocks.
surface.props.unshift(prop("landingPad",padX,padY,144,143,"Plateforme de descente"),
  prop("road",1084,477,202,16),prop("road",1177,496,15,53),
  prop("road",1272,515,207,16),prop("road",1367,680,16,346),
  prop("road",1284,845,183,17),prop("road",1200,1725,17,1760),
  prop("road",1200,2604,100,23),prop("landingPad",1251,2583,65,44));
for (const [lx,ly,rx,ry] of [[266,743,400,704],[415,695,489,661],[497,656,555,633],
                              [588,622,710,588],[744,579,936,571]]) {
  // The sloped northern windbreak is built in short sections. Leave the signed gate open.
  const [x0,y0]=survey(lx,ly),[x1,y1]=survey(rx,ry);
  const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/8));
  for(let i=0;i<n;i++) {
    const q=(i+.5)/n;
    solid(surface,"rib",x0+(x1-x0)*q,y0+(y1-y0)*q,Math.abs(x1-x0)/n+0.25,2.3);
  }
}
topographicMark(326,450,"Plateforme d’atterrissage");
topographicMark(685,618,"Porte du brise-vent");
topographicMark(778,628,"Sas nord · A");
topographicMark(776,960,"Centre de la colonie · B");
topographicMark(491,979,"Sas ouest · C");
topographicMark(1095,1048,"Sas est · D");
topographicMark(784,1254,"Sas sud · E");
topographicMark(638,1174,"Rampe des véhicules");
surface.landmarks.push(mark(apX,apY,"Processeur atmosphérique"),mark(1200,1570,"Piste du processeur"),
  mark(1970,600,"Chaîne d’Ilium"),mark(2350,620,"Col d’Ilium"),mark(2890,452,"Vallée des éclaireurs"),
  mark(3460,515,"Épave extraterrestre"),mark(3310,610,"Aire de dépose de l’épave"));

surface.props.push(prop("freightCase",padX+7,padY+3,2.5,1.57),
  prop("workLight",padX+6,padY+5,.95,.84),prop("cableReel",padX+7.8,padY+5,1.1,.95),
  prop("landingPad",3310,610,62,42),
  prop("beacon",1209,1163,2.2,2.2),prop("beacon",1191,1720,2.2,2.2),
  prop("beacon",1209,2130,2.2,2.2),prop("crate",1290,2613,6,4),
  prop("beacon",1394,696,2,2),prop("beacon",2016,631,2,2),
  prop("beacon",2340,607,2,2),prop("crate",3319,621,6,3));
solid(surface,"processor",apX,apY,146,120,"Processeur atmosphérique");
surface.props.at(-1).artSubject="prop_aps_cooling_tower";
for(const [x,y] of [[1081,2655],[1090,2695],[1301,2680],[1313,2718]]) solid(surface,"tank",x,y,14,16);
for(const [x,y] of [[1102,660],[1112,658],[1274,711],[1268,740],[1224,751]]) {
  surface.props.push(prop("crate",x,y,4.8,2.4));
}

// The wreck's horseshoe keeps its inner courtyard and the approach on the south side clear.
surface.props.push(prop("derelict",3460,515,212,154));
surface.walls.push([3374,464,172,31],[3358,487,33,61],[3372,532,26,31],
  [3526,489,31,65],[3508,536,32,30]);
for (const feature of surface.props) {
  if (feature.kind==="road") feature.material="wetConcrete";
  if (feature.kind==="landingPad") feature.material="colonyDeck";
}
const rockBands = [
  [[215,240],[670,214],[857,339]], [[490,930],[666,1102],[720,1380]],
  [[1495,306],[1756,433],[1909,476]], [[1760,865],[1990,821],[2220,729]],
  [[2039,300],[2270,409],[2480,486]], [[2420,845],[2556,775],[2720,720]],
  [[2690,209],[2920,276],[3130,259]], [[3030,828],[3330,764],[3660,785]],
  [[789,1670],[890,1945],[868,2120]], [[1465,1380],[1570,1640],[1585,1840]],
  [[1470,2140],[1570,2385],[1595,2560]]
];
for (const band of rockBands) {
  for (let i=1;i<band.length;i++) {
    const [ax,ay]=band[i-1],[bx,by]=band[i];
    for (let n=0;n<6;n++) {
      const q=n/6, x=ax+(bx-ax)*q, y=ay+(by-ay)*q;
      const w=14+(i*7+n*13)%28, h=9+(i*5+n*11)%21;
      solid(surface,"rock",x,y,w,h);
    }
  }
}
surface.enemies.push(enemy(1353,839),enemy(1210,1340),enemy(1180,2105),
  enemy(1255,2606),enemy(2360,605),enemy(3318,602));

const traffic = room("traffic","Tour de contrôle et liaison","industrial",46,23);
barrier(traffic,true,23,1,22,[[12,3.2]]);
traffic.props.push(prop("console",8,7,7,2),prop("console",37,9,6,2),prop("beacon",33,17,2,2));
traffic.landmarks.push(mark(11,11,"Trafic aérien"),mark(32,9,"Liaison orbitale"));

const home=blockPlan("block-a","Bloc A · logements","colony",58,72,[
  ["Appartements nord","Habitation A1"],["Foyer commun","Bureaux des résidents"],["Coursive ouest","Logements familiaux"]
]);
for(const [x,y] of [[7,5],[9,17],[43,9],[9,51],[50,59]]) solid(home,"bunk",x,y,3.6,1.7);
home.props.push(prop("table",43,35,4,2),prop("console",13,38,2.6,1.2));
const command=blockPlan("block-b","Bloc B · commandement et coursive","colony",58,72,[
  ["Administration","Officiers de permanence"],["Coursive principale","Logements du commandement"],
  ["Escalier de service","Archives du personnel"]
]);
command.props.push(prop("table",13,9,4,2),prop("console",43,12,3,1),
  prop("bunk",47,35,3.5,1.6),prop("crate",8,57,3,2),prop("console",42,63,3,1));
const commercial=blockPlan("block-c","Bloc C · bureaux de la compagnie","colony",75,72,[
  ["Magasin de pièces","Bureaux commerciaux"],["Registre des concessions","Comptabilité"],
  ["Fret","Services de la compagnie"]
]);
commercial.props.push(prop("crate",12,8,5,3),prop("crate",22,15,4,3),prop("console",18,31,4,1.6),
  prop("table",57,32,5,2),prop("console",56,62,4,1.3));
const family=blockPlan("block-d","Bloc D · familles et loisirs","colony",112,57,[
  ["Réfectoire","Salle de détente"],["Aire des familles","Réserve"],["Coursive D","Quartiers des familles"]
]);
for(const x of [12,23,36]) family.props.push(prop("table",x,7,4,2));
family.props.push(prop("crate",91,24,4,3),prop("bunk",84,46,3.5,1.6),prop("vent",18,47,2.5,2.5));
family.enemies.push(enemy(81,45,"hugger"));
const ground=blockPlan("block-e","Bloc E · géologie et services","industrial",70,94,[
  ["Bureau Weyland-Yutani","Bureau des concessions"],["Bureau des prospecteurs","Bureau du directeur adjoint"],
  ["Géolabo ouest","Géolabo est"],["Laboratoire stérile","Ascenseur de fret"]
]);
ground.props.push(prop("console",16,10,4,1.5),prop("console",53,11,3,1.3),
  prop("table",16,52,5,2),prop("table",53,54,5,2),prop("grate",53,80,5,5),
  prop("console",13,83,3,1.5));
const upper=blockPlan("operations","Bloc E · opérations et Medlab","medical",70,94,[
  ["Chirurgie","Bureau médical"],["Stase et Medlab","Morgue"],
  ["Laboratoire de Bishop","Énergie et ventilation"],["Opérations","Maintenance et ascenseur"]
]);
upper.props.push(prop("bed",15,11,4.2,2),prop("bed",52,35,4.2,2),
  prop("table",17,55,4,2),prop("grate",54,78,4.2,4.2));
upper.surface="colonyDeck";
upper.props.push(prop("surgicalTable",18.1,14.1,2.65,1.47),
  prop("surgicalMultilight",19.53,13.4,1.25,1.4),
  prop("bishopConduit",20,35,2.12,1.18),prop("portableTerminal",21.53,35.1,.72,.66));
upper.landmarks.push(mark(18.1,14.1,"Table de chirurgie"),mark(20,35,"Medlab · conduit de Bishop"));
for(const y of [28,32,36]) upper.props.push(prop("tank",8,y,1.8,1.8));
upper.props.push(prop("table",14,82,4.5,3),prop("console",9,73,3,1.2),prop("operationsCRT",21,72.4,1.55,1.55));
const operationsBreaker = point("operations",51,58,"Rétablir le courant de secours");
const operationsConsole = point("operations",21,74,"Transférer le plan d’Opérations");
const operationsVents = [{x:29,y:85,at:3}, {x:7,y:86,at:10}];
upper.props.push(prop("operationsBreaker",51,56.5,1.1,1.6),
  prop("cableReel",48.8,55.6,1.2,1.05),prop("workLight",24,73.1,.9,.8));
for (const vent of operationsVents) {
  upper.props.push({...prop("operationsVent",vent.x,vent.y,2,1.84), opensAt:vent.at});
}
const post=room("post","Bureau de poste colonial","colony",38,27);
barrier(post,true,19,1,26,[[14,3]]);
post.props.push(prop("console",7,7,4,2),prop("crate",29,20,3,2));
post.landmarks.push(mark(11,8,"Guichet"),mark(29,17,"Tri du fret"));
const bar=room("billy","Bar de Billy","colony",19,18);
bar.props.push(prop("table",6,6,8,1.6),prop("table",12,11,2.7,2.7));
const casino=room("casino","Casino de Tannen","colony",34,26);
casino.props.push(prop("table",7,8,4,2),prop("table",19,9,4,2),prop("console",26,18,3,1.4));
casino.landmarks.push(mark(10,13,"Salle de jeu"),mark(26,20,"Passerelle du bloc E"));

const service=room("service","Tunnel de service · sous-sol","industrial",22,2000);
service.surface="serviceGrating";
service.props.push(prop("workLight",13.3,7,.92,.82),prop("cableReel",14.4,7.3,1.2,1.05));
for(let y=50;y<1990;y+=50) {
  service.props.push(prop("pipe",3.2,y,1.2,48),prop("grate",11,y,8,6));
  if (y%250===0) service.landmarks.push(mark(11,y,"Canalisation · "+y+" m"));
}
for(const y of [320,1020,1670]) {
  barrier(service,false,y,1,21,[[11,6]]);
  service.props.push(prop("beacon",5.5,y-2,1.4,1.4));
}
service.enemies.push(enemy(14,248,"hugger"),enemy(11,1454));

const processor=room("processor","Processeur · échangeur et passerelles","industrial",146,120);
barrier(processor,true,35,1,119,[[17,6],[68,6],[100,5]]);
barrier(processor,true,111,1,119,[[26,6],[65,6],[100,5]]);
barrier(processor,false,54,36,110,[[47,4.5],[94,5]]);
for(const x of [52,74,96]) for(const y of [32,81]) solid(processor,"tank",x,y,8,11);
processor.props.push(prop("console",15,30,4,1.7),prop("grate",126,98,8,8));
processor.props.push(prop("workLight",128.5,98,1.0,.89));
processor.landmarks.push(mark(19,14,"Accès de service"),mark(75,22,"Échangeurs de chaleur"),
  mark(76,92,"Passerelle inférieure"),mark(125,89,"Descente sous les échangeurs"));
const hive=room("hive","Sous les échangeurs · ruche","hive",107,78);
// Reusable scenery retains the measured gameplay obstacles and the two
// accessible routes around each column. These decorative pieces add no solids.
hive.hiveModules=[
  {kind:"wall_corner",x:.8,y:.8,width:4},
  {kind:"wall_corner",x:106.2,y:.8,width:4,angle:Math.PI/2},
  {kind:"wall_corner",x:106.2,y:77.2,width:4,angle:Math.PI},
  {kind:"wall_corner",x:.8,y:77.2,width:4,angle:-Math.PI/2},
  {kind:"resin_patch",x:12,y:42,width:7},
  {kind:"resin_patch",x:37,y:39,width:8},
  {kind:"resin_patch",x:63,y:56,width:7},
  {kind:"resin_patch",x:91,y:58,width:10},
  {kind:"cocoon",x:47,y:51,width:2.7},
  {kind:"cocoon",x:49,y:58,width:2.6},
  {kind:"cocoon",x:77,y:52,width:2.7}
];
for(let x=5;x<105;x+=6){
  hive.hiveModules.push({kind:"wall_straight",x,y:.45,width:7});
  hive.hiveModules.push({kind:"wall_straight",x,y:77.55,width:7,angle:Math.PI});
}
for(let y=5;y<77;y+=6){
  hive.hiveModules.push({kind:"wall_straight",x:.45,y,width:7,angle:-Math.PI/2});
  hive.hiveModules.push({kind:"wall_straight",x:106.55,y,width:7,angle:Math.PI/2});
}
for(const [x,y,w,h] of [[20,17,6,21],[39,14,5,17],[60,20,7,25],[83,15,5,18],
                         [25,57,7,24],[48,55,6,17],[76,55,8,23]]) {
  solid(hive,"rib",x,y,w,h);
}
for(const [x,y] of [[11,44],[33,41],[42,66],[66,58],[84,46],[90,25]]) hive.props.push(prop("egg",x,y,1.25,1.5));
hive.landmarks.push(mark(15,11,"Niveau des conduites"),mark(55,38,"Chambre des cocons"),
  mark(91,61,"Paroi résinée"));
hive.enemies.push(enemy(44,39),enemy(76,43,"hugger"));

const vestibule=room("derelict-entry","Derelict · galerie costale","derelict",94,46);
for(let x=12;x<90;x+=9) {
  const bend=5*Math.sin((x-7)/20);
  solid(vestibule,"rib",x,8+bend,2.8,9);solid(vestibule,"rib",x,37+bend,2.8,8);
}
vestibule.landmarks.push(mark(8,24,"Ouverture dans la coque"),mark(78,24,"Galerie du pilote"));
const pilot=room("pilot","Derelict · chambre du pilote","derelict",74,65);
solid(pilot,"pilot",38,29,13,14);
for(const [x,y] of [[18,12],[56,12],[12,40],[62,40]]) solid(pilot,"rib",x,y,3.4,9);
pilot.props.push(prop("grate",56,47,5,5));
pilot.landmarks.push(mark(37,40,"Siège du pilote fossile"),mark(56,48,"Brèche vers la soute"));
const hold=room("eggs","Derelict · soute aux œufs","derelict",106,74);
for(const [x,y] of [[17,14],[35,14],[53,14],[71,14],[89,14],
                      [17,60],[35,60],[53,60],[71,60],[89,60]]) solid(hold,"rib",x,y,3,10);
for(let row=0;row<5;row++) for(let col=0;col<9;col++) {
  const x=15+col*9+(row%2)*3.8, y=21+row*7;
  if(col!==4 || row===0 || row===4) hold.props.push(prop("egg",x,y,1.35,1.55));
}
hold.landmarks.push(mark(50,36,"Voile au-dessus de la couvée"),mark(92,50,"Alvéoles enfouies"));
hold.enemies.push(enemy(53,45,"hugger"),enemy(87,51,"hugger"));

function fromSurface(px,py,inside,ix,iy,insideName,surfaceName) {
  const [x,y]=survey(px,py);
  link(surface,x,y,inside,ix,iy,insideName,surfaceName);
}
fromSurface(399,596,traffic,18,3,"Contrôle du trafic","Plateforme de descente");
fromSurface(775,628,home,29,3,"A · sas nord","Cour du sas nord");
fromSurface(706,953,command,3,36,"B · coursive centrale","Cour intérieure");
fromSurface(490,976,commercial,3,36,"C · sas ouest","Cour ouest");
fromSurface(1091,1046,family,109,28,"D · sas est","Cour est");
fromSurface(780,1252,ground,35,91,"E · sas sud","Rampe sud");
fromSurface(738,830,post,3,14,"Bureau de poste","Cour de la poste");
fromSurface(616,775,bar,3,9,"Bar de Billy","Châteaux d’eau");
fromSurface(588,1060,casino,3,12,"Casino de Tannen","Voie de desserte");
link(home,29,68,post,14,3,"Coursive vers la poste","Quartiers du bloc A");
link(post,14,24,command,29,3,"Bloc B","Bureau de poste");
link(home,4,35,bar,16,9,"Bar de Billy","Coursive résidentielle");
link(command,3,26,commercial,71,36,"Passerelle vers les bureaux C","Commandement du bloc B");
link(command,55,36,family,3,28,"Passerelle des familles","Commandement du bloc B");
link(command,29,69,ground,35,3,"Bloc E · laboratoires","Bloc B · coursive");
link(ground,52,82,upper,53,82,"Ascenseur · opérations et Medlab","Ascenseur · géologie");
link(casino,30,15,upper,7,7,"Passerelle vers le bloc E","Passerelle du casino");
link(upper,60,88,service,11,5,"Descendre au tunnel de service","Maintenance · bloc E");
link(service,11,1995,processor,16,111,"Processeur · sas technique","Tunnel de la colonie");
link(surface,apX,apY-65,processor,73,3,"Entrer dans le processeur","Cour du processeur");
link(surface,apX+78,apY+37,processor,141,98,"Accès de maintenance","Route de maintenance");
link(processor,126,98,hive,9,10,"Descendre dans la ruche","Ascenseur des échangeurs");
link(surface,3460,502,vestibule,4,23,"Entrer dans le Derelict","Vallée du Derelict");
link(vestibule,89,23,pilot,4,32,"Chambre du pilote","Galerie de la coque");
link(pilot,56,47,hold,7,36,"Descendre dans la soute","Remonter au siège du pilote");

export const hadley = {
  id:"hadley",name:"Hadley’s Hope · LV-426",
  description:"Rétablissez le courant de secours au bloc E, transmettez le plan d’Opérations, puis inspectez la ruche et l’épave au-delà d’Ilium.",
  zones:[surface,traffic,home,command,commercial,family,ground,upper,post,bar,casino,service,processor,hive,vestibule,pilot,hold],
  start:{zone:"lv426",x:padX+10,y:padY+6},
  vehicles:[{kind:"apc",zone:"lv426",x:padX+13,y:padY+4,heading:0},
    {kind:"dropship",zone:"lv426",x:padX-13,y:padY-4,heading:0},
    {kind:"loader",zone:"lv426",x:padX+14.5,y:padY+10,heading:0}],
  // Optional surface logistics exercise. Keep the existing objective and seat
  // indices stable for the free-roam and horde saves.
  freight:{
    dock:{zone:"lv426",x:padX+27,y:padY+10},
    crates:[{id:"A",zone:"lv426",x:padX+17,y:padY+10},{id:"B",zone:"lv426",x:padX+17,y:padY+15}]
  },
  objectives:[
    operationsConsole,
    point("hive",91,61,"Relever la signature des cocons"),
    point("pilot",38,40,"Relever la position du pilote"),
    point("eggs",53,37,"Cartographier la couvée")
  ],
  operations:{objective:0,breaker:operationsBreaker,vents:operationsVents,range:8,duration:18},
  extraction:point("lv426",padX+7,padY+12,"Rejoindre la plateforme coloniale")
};
