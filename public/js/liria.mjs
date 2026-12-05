const modelUrl=new URL('../assets/fighters/liria/combat.glb',import.meta.url).href;
let renderer,loading=false,failed=false;
function program(gl){
 const p=gl.createProgram();
 const sources=[
  [gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec2 tex;varying vec2 uv;
   uniform vec4 rotation;uniform vec3 translation;
   void main(){vec3 q=rotation.xyz;
    vec3 world=pos+2.0*cross(q,cross(q,pos)+rotation.w*pos)+translation;
    gl_Position=vec4(world.x*0.98,(world.y-0.90)*1.05,-world.z,1.);
    uv=tex;}`],
  [gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 uv;uniform sampler2D atlas;
    void main(){vec4 color=texture2D(atlas,uv);if(color.a<0.35)discard;gl_FragColor=vec4(color.rgb,1.);}`]
 ];
 for(const [type,src] of sources){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
}
async function loadRenderer(){
 const surface=document.createElement('canvas');surface.width=surface.height=384;
 const gl=surface.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL unavailable');
 const response=await fetch(modelUrl);if(!response.ok)throw Error('Liria model unavailable');
 const bytes=await response.arrayBuffer(),header=new DataView(bytes),len=header.getUint32(12,true);
 const model=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len))),offset=28+len;
 const array=i=>{
  const a=model.accessors[i],v=model.bufferViews[a.bufferView],Type=a.componentType===5123?Uint16Array:Float32Array;
  return new Type(bytes,offset+(v.byteOffset||0),a.count*({VEC4:4,VEC3:3,VEC2:2,SCALAR:1}[a.type]));
 };
 const view=model.bufferViews[model.images[0].bufferView];
 const blob=new Blob([new Uint8Array(bytes,offset+view.byteOffset,view.byteLength)],{type:'image/png'});
 const image=new Image(),url=URL.createObjectURL(blob);image.src=url;
 try{await image.decode();}finally{URL.revokeObjectURL(url);}
 const p=program(gl);gl.useProgram(p);
 function buffer(target,data){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;}
 const chunks=model.nodes.map(n=>{
  const prim=model.meshes[n.mesh].primitives[0],indices=array(prim.indices);
  return {origin:n.translation,pos:buffer(gl.ARRAY_BUFFER,array(prim.attributes.POSITION)),uv:buffer(gl.ARRAY_BUFFER,array(prim.attributes.TEXCOORD_0)),indices:buffer(gl.ELEMENT_ARRAY_BUFFER,indices),count:indices.length};
 });
 const clips=Object.fromEntries(model.animations.map(a=>{
  const channels=a.channels.map(c=>({node:c.target.node,path:c.target.path,data:array(a.samplers[c.sampler].output)}));
  const times=array(a.samplers[0].input);return [a.name,{channels,frames:times.length-1,duration:times[times.length-1]}];
 }));
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const pos=gl.getAttribLocation(p,'pos'),uv=gl.getAttribLocation(p,'tex'),tr=gl.getUniformLocation(p,'translation'),rot=gl.getUniformLocation(p,'rotation');
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uv);
 const transforms=chunks.map(()=>({translation:new Float32Array(3),rotation:new Float32Array(4)}));
 let last='';
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;loading=false;});
 return (mode,t)=>{
  const key=mode+':'+t;if(key===last)return surface;last=key;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(let i=0;i<chunks.length;i++){transforms[i].translation.set(chunks[i].origin);transforms[i].rotation.set([0,0,0,1]);}
  const clip=clips[mode];
  if(clip){
   const phase=mode==='Block'?Math.min(1,t):((t/60)%clip.duration)/clip.duration;
   const f=phase*clip.frames,lo=Math.floor(f),hi=Math.min(clip.frames,lo+1),u=f-lo;
   for(const c of clip.channels){
    const out=transforms[c.node][c.path],n=out.length;
    for(let j=0;j<n;j++)out[j]=c.data[lo*n+j]*(1-u)+c.data[hi*n+j]*u;
    if(n===4){const length=Math.hypot(...out);for(let j=0;j<4;j++)out[j]/=length;}
   }
  }
  for(let i=0;i<chunks.length;i++){
   const c=chunks[i];gl.uniform3fv(tr,transforms[i].translation);gl.uniform4fv(rot,transforms[i].rotation);
   gl.bindBuffer(gl.ARRAY_BUFFER,c.pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,c.uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.indices);gl.drawElements(gl.TRIANGLES,c.count,gl.UNSIGNED_SHORT,0);
  }
  return surface;
 };
}
export function liriaFrame(mode,time){
 if(!loading&&!failed){loading=true;loadRenderer().then(r=>renderer=r).catch(()=>{failed=true;});}
 return renderer?.(mode,time);
}
