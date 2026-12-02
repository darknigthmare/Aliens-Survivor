// The fixed geometry is in metres. Props and landmarks use centres; collision rects use top-left corners.
export function prop(kind, x, y, w, h, label) {
  return {kind,x,y,w,h,...(label ? {label} : {})};
}
export function mark(x,y,label) { return {x,y,label}; }
export function enemy(kind,x,y) { return {kind,x,y}; }
export function point(zone,x,y,label) { return {zone:zone.id,x,y,label}; }
export function sector(id,name,theme,exterior,w,h,walls,props,landmarks,enemies=[]) {
  return {id,name,theme,exterior,w,h,walls,props,landmarks,enemies,portals:[]};
}

// Fill the complement of hand-drawn rooms and passages with solid hull.
// Equal wall spans in consecutive horizontal bands become a single rectangle.
export function inside(id,name,theme,w,h,floors,props,landmarks,enemies=[],obstacles=[]) {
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
export function link(first, a, second, b, there=second.name, back=first.name) {
  first.portals.push({x:a[0],y:a[1],to:second.id,exitX:b[0]+b[2],exitY:b[1]+b[3],label:there});
  second.portals.push({x:b[0],y:b[1],to:first.id,exitX:a[0]+a[2],exitY:a[1]+a[3],label:back});
}
