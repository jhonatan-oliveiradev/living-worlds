export const art = { width:1817, height:866 };
export function fitScene(w:number,h:number,overscan=1.035) {
  const width=Math.max(1,w),height=Math.max(1,h);
  return Math.max(width/art.width,height/art.height)*overscan;
}
export function ease(current:number,target:number,dt:number,speed=5) {
  return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*speed));
}

// Very wide displays preserve Ione's silhouette instead of cropping her head and boots.
export function sceneFraming(w:number,h:number){
  const width=Math.max(1,w),height=Math.max(1,h);
  const wide=width/height>2.5;
  return {scale:wide?Math.min(width/art.width,height/art.height)*.98:fitScene(width,height),wide};
}
