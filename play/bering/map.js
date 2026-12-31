/* The mesh uses the original film's terrain. Its E/N plane is rotated 24°
   to place the islands side by side. Coast ripples show distance, not depth. */
function buildIslands(canvas,mesh,coats=[]){
  const {n,m,step,x0,y0,angle}=mesh;
  const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const height=decode(mesh.height),shore=decode(mesh.shore);
  const a=angle*Math.PI/180;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const left=x=>x*Math.cos(a);
  const elevation=(x,y)=>{
    const i=Math.max(0,Math.min(n-2,Math.floor(x))),j=Math.max(0,Math.min(m-2,Math.floor(y)));
    const p=j*n+i,dx=x-i,dy=y-j;
    return (height[p]*(1-dx)+height[p+1]*dx)*(1-dy)+(height[p+n]*(1-dx)+height[p+n+1]*dx)*dy;
  };
  const light=new Uint8Array(n*m);
  const shoreLight=new Float32Array(1021);
  for(let i=0;i<shoreLight.length;i++){
    const r=i*.25,wave=Math.cos(r*.248),rim=1/(1+.068*r*r),fade=1-r/255;
    shoreLight[i]=fade*fade*(18+7*wave+14*Math.pow(Math.max(0,wave),12))+rim*42;
  }
  for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
    const k=i+j*n;if(!height[k])continue;
    const dx=(height[k+1]-height[k-1])/14,dy=(height[k+n]-height[k-n])/14;
    light[k]=255*clamp(.34+.67*(.64*dx+.48*dy+.4)/Math.sqrt(dx*dx+dy*dy+1));
  }
  function render(width,heightCSS,overhead){
    const ratio=Math.min(2.3,Math.max(1.4,(window.devicePixelRatio||1)*1.35),1600/width,940/heightCSS);
    const W=Math.max(1,Math.round(width*ratio)),H=Math.max(1,Math.round(heightCSS*ratio));
    canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d'),layer=g.createImageData(W,H),data=layer.data;
    const colors=coats.map(el=>{
      el.width=W;el.height=H;return el.getContext('2d').createImageData(W,H);
    });
    const depth=new Float32Array(H);
    for(let k=0;k<H;k++)depth[k]=.6+.4*Math.sin(k/H*Math.PI);
    const pitch=overhead?1:.489;
    const scale=Math.min(W/14.85,H/(overhead?9.8:5.06));
    const centerX=.525*W+.46*scale,centerY=H*.507;
    const dy=scale*pitch,vert=overhead?0:scale*.82/174;
    function point(x,y,z=0){
      const u=left(x)+Math.sin(a)*y,v=left(y)-Math.sin(a)*x;
      return [centerX+scale*u,centerY-v*dy-z*174*vert];
    }
    const ground=(x,y)=>{
      const [u,v]=point(x,y);
      const z=elevation(((u-centerX)/scale-x0)/step,(y0-(centerY-v)/dy)/step);
      return [u,v-z*vert];
    };
    const features=[ground(-3.98,1.63),ground(2.51,-1.62)];
    let seed=62;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    // Raster soil and water from the back of each projected column forward.
    for(let x=0;x<W;x++){
      const U=(x-centerX)/scale,fx=(U-x0)/step;
      const i=Math.floor(fx),dx=fx-i,near=i>=0&&i<n-1;
      const seabed=.33+.8*Math.exp(-U*U/48);
      for(let y=0,idx=x*4;y<H;y++,idx+=W*4){
        const fy=(y0-(centerY-y)/dy)/step,j=Math.floor(fy);
        let d=255;
        if(near&&j>=0&&j<m-1){
          const p=j*n+i,t=fy-j;
          d=((1-dx)*shore[p]+dx*shore[p+1])*(1-t)+((1-dx)*shore[p+n]+dx*shore[p+n+1])*t;
        }
        const noise=(rand()-.5)*6+(rand()-.5)*3;
        const intensity=seabed*depth[y];
        const glint=shoreLight[Math.round(d*4)];
        data[idx]=2+intensity*7+noise+.57*glint;
        data[idx+1]=16+intensity*20+noise+1.22*glint;
        data[idx+2]=29+intensity*26+noise+1.22*glint;
        data[idx+3]=255;
      }
      if(!near)continue;
      const stepY=Math.min(1,1/(step*dy));
      const tones=colors[U<0?0:1]?.data;
      let prev=0,prevEnd=0;
      for(let j=0;j<m-1;j+=stepY){
        const k=Math.floor(j),p=k*n+i;
        const t=j-k;
        const z=((1-dx)*height[p]+dx*height[p+1])*(1-t)+((1-dx)*height[p+n]+dx*height[p+n+1])*t;
        const seaY=centerY-(y0-j*step)*dy;
        if(z<1&&!prev)continue;
        const top=Math.round(seaY-z*vert);
        const l=(((1-dx)*light[p]+dx*light[p+1])*(1-t)+((1-dx)*light[p+n]+dx*light[p+n+1])*t)/255;
        const fine=rand()-.5;
        const snowy=clamp(.10+z/275+l*.56+fine*.13);
        const contours=overhead?Math.min(1,Math.abs(z%29-14.5)*.37):1;
        const lum=clamp(l*.85+.12+fine*.13)*(.82+.18*contours);
        const R=15+(92+149*snowy)*lum,G=40+(102+116*snowy)*lum,B=65+(108+89*snowy)*lum;
        const warm=U<0;
        const cr=warm?R*1.14+28:R*.45,cg=warm?G*.83+13:G*1.10,cb=warm?B*.59:B*1.17+11;
        const lo=prev?Math.min(prevEnd,top):Math.min(top,Math.round(seaY)),hi=prev?Math.max(prevEnd,top):Math.round(seaY);
        for(let yy=Math.max(0,lo);yy<=Math.min(H-1,hi);yy++){
          const idx=4*(x+yy*W);
          data[idx]=R;data[idx+1]=G;data[idx+2]=B;data[idx+3]=255;
          if(tones){tones[idx]=cr;tones[idx+1]=cg;tones[idx+2]=cb;tones[idx+3]=255}
        }
        prevEnd=top;prev=z>=1?1:0;
      }
    }
    g.putImageData(layer,0,0);
    colors.forEach((img,i)=>coats[i].getContext('2d').putImageData(img,0,0));
    g.save();
    // Original film's schematic date line follows local east coordinate zero.
    const lineAngle=Math.atan(Math.tan(a)/pitch);
    const A=point(0,-60),B=point(0,60);
    g.beginPath();g.moveTo(...A);g.lineTo(...B);
    g.strokeStyle='#f7dc98';g.lineWidth=ratio*1.2;g.setLineDash([ratio*5,ratio*4]);g.stroke();g.restore();
    const north=[Math.sin(a),-pitch*Math.cos(a)];
    g.save();g.translate(W*.06,Math.min(H*.24,42*ratio));
    g.scale(ratio,ratio);g.fillStyle='#bad7df';g.textAlign='center';g.font='bold 10px Arial';g.fillText('N',0,-13);
    g.rotate(Math.atan2(north[0],-north[1]));g.beginPath();g.moveTo(0,-10);g.lineTo(4,8);g.lineTo(0,5);g.lineTo(-4,8);g.closePath();g.fill();g.restore();
    const pin=features.map(([x,y])=>[x/W,y/H]);
    return {pin,center:[centerX/W,centerY/H],lineAngle};
  }
  return render;
}
