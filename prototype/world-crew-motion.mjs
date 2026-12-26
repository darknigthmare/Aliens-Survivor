import {capacity,reloadTime} from "./world-ammo.mjs";

// En mode classique, le geste seul est rythmé par les salves.
const magazines=new WeakMap();
export function recordCrewShot(m){
  const cycle=magazines.get(m)??{count:0};
  cycle.count=(cycle.count+1)%capacity(m);
  cycle.shotAt=m.shotAt;
  cycle.zone=m.zone;
  cycle.duration=Math.min(.91,m.cooldown-.16);
  magazines.set(m,cycle);
}

export function crewReload(m,time,clip){
  if(clip){
    if(!m.hp||m.aboard||!clip.reload)return 0;
    const duration=reloadTime(m);
    return Math.max(0,(duration-clip.reload-.12)/(duration-.12));
  }
  const cycle=magazines.get(m);
  if(!cycle||cycle.count||cycle.shotAt!==m.shotAt||cycle.zone!==m.zone||
     !m.hp||m.aboard||!m.cooldown||cycle.duration<=0)return 0;
  // Conserver 120 ms pour le recul et 40 ms de reprise, y compris sous bonus.
  const u=(time-cycle.shotAt-.12)/cycle.duration;
  return u>0&&u<1?u:0;
}

// Même séquence d’appuis indexée sur le chemin effectivement parcouru.
// La charge portée module la bascule des épaules, pas la vitesse au sol.
const profiles={
  marine:    {lift:.040,sway:.046,roll:.033,kick:.087,turn:.40,reach:35},
  medic:     {lift:.027,sway:.061,roll:.071,kick:.064,turn:.56,reach:25},
  scout:     {lift:.048,sway:.028,roll:.036,kick:.044,turn:.45,reach:49},
  engineer:  {lift:.024,sway:.067,roll:.084,kick:.052,turn:.68,reach:29},
  synthetic: {lift:.013,sway:.014,roll:.016,kick:.026,turn:.33,reach:41},
  pilot:     {lift:.045,sway:.032,roll:.064,kick:.071,turn:.60,reach:53}
};
export function crewMotion(m,time,walking,clip){
  const profile=profiles[m.role];
  const age=time-m.shotAt,aim=age>=0&&age<.18;
  const phase=m.stride*Math.PI/20;
  const step=walking?Math.sin(phase):0;
  const kick=aim?(1-age/.18)**2:0;
  const reload=crewReload(m,time,clip);
  const tuck=Math.sin(reload*Math.PI);
  return {
    aim,reload,reach:profile.reach,
    pitch:(walking?profile.lift*Math.cos(2*phase):0)-profile.kick*kick-.085*tuck,
    sway:profile.sway*step*(aim?.25:1),
    roll:aim?0:profile.roll*step-profile.turn*tuck,
    rock:walking?-profile.roll*.65*step:0
  };
}
