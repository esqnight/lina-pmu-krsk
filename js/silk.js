import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Both layers share the same Perlin displacement, including the pointer pull.
const surface = `
uniform float phase;
uniform vec2 pull;
vec3 gradientAt(vec3 lattice) {
  vec3 p = fract(lattice * vec3(.1031,.1030,.0973));
  p += dot(p, p.yxz + 33.33);
  return normalize(fract((p.xxy+p.yxx)*p.zyx)*2.-1.);
}
float perlin(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  vec3 u=f*f*f*(f*(f*6.-15.)+10.);
  vec3 X=vec3(1,0,0), Y=X.yxz, Z=X.yzx;
  return mix(
    mix(mix(dot(gradientAt(i),f),dot(gradientAt(i+X),f-X),u.x),
        mix(dot(gradientAt(i+Y),f-Y),dot(gradientAt(i+X+Y),f-X-Y),u.x),u.y),
    mix(mix(dot(gradientAt(i+Z),f-Z),dot(gradientAt(i+X+Z),f-X-Z),u.x),
        mix(dot(gradientAt(i+Y+Z),f-Y-Z),dot(gradientAt(i+X+Y+Z),f-X-Y-Z),u.x),u.y),u.z);
}
vec3 drape(vec3 p) {
  float n=perlin(p*.74+vec3(.1*phase,.15*phase,1.2));
  vec3 v=p*(1.+.29*n+.12*sin(2.45*p.y+phase*.6+p.x));
  v.x+=.66*sin(p.y*1.5+phase*.42);
  v.xy+=pull*(.62+.32*sin(p.x+p.y));
  v.z+=.23*sin(3.*v.x+phase*.5);
  return v;
}
vec3 silkNormal(vec3 p) {
  vec3 n=normalize(p);
  vec3 tangent=normalize(cross(n,abs(n.y)<.98?vec3(0,1,0):vec3(1,0,0)));
  vec3 bitangent=cross(n,tangent);
  vec3 v=drape(p);
  return normalize(cross(drape(p+.01*tangent)-v,drape(p+.01*bitangent)-v));
}`;

function start(canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha:true, antialias:true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 40);
  camera.position.z = 9;
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(room, .04);
  scene.environment = reflection.texture;
  pmrem.dispose();
  room.dispose();
  const uniforms = { phase:{value:0}, pull:{value:new THREE.Vector2()} };
  const geometry = new THREE.SphereGeometry(2.2, 128, 128);
  const pigment = new THREE.MeshPhysicalMaterial({
    color:0xC47460, metalness:0.35, roughness:0.15,
    clearcoat:1.0, clearcoatRoughness:0.055, iridescence:0.48,
    transmission:0.08, thickness:.64, ior:1.38, iridescenceThicknessRange:[110,255]
  });
  pigment.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = surface + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = silkNormal(position);')
      .replace('#include <begin_vertex>', 'vec3 transformed = drape(position);');
  };
  const drop = new THREE.Mesh(geometry, pigment);
  const pearl = new THREE.ShaderMaterial({
    uniforms:{ ...uniforms, blush:{value:new THREE.Color('#8C4A3B')}, shine:{value:new THREE.Color('#FFF8F5')} },
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:surface+`
      varying vec3 N;
      varying vec3 V;
      void main(){
        vec4 view=modelViewMatrix*vec4(drape(position),1.);
        N=normalMatrix*silkNormal(position);
        V=-view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec3 N;
      varying vec3 V;
      uniform vec3 blush, shine;
      uniform float phase;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(1.-clamp(dot(n,normalize(V)),0.,1.),2.);
        float fold=.5+.5*sin(6.*n.x+3.*n.y+phase*.32);
        float glow=smoothstep(.87,1.,fold);
        gl_FragColor=vec4(mix(blush,shine,clamp(glow*.65+rim,0.,1.)),.24+.28*rim);
        #include <colorspace_fragment>
      }`
  });
  const sheen = new THREE.Mesh(geometry, pearl);
  sheen.renderOrder = 2;
  drop.add(sheen);
  scene.add(drop);
  const key = new THREE.DirectionalLight(0xfff8f5, 2.65);
  key.position.set(-3,4,4);
  const edge = new THREE.DirectionalLight(0xffd4c4, 2.2);
  edge.position.set(4,1,-2);
  scene.add(key,edge);
  scene.environmentIntensity = .66;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const target = new THREE.Vector2();
  const hero = canvas.parentElement;
  const portrait = hero.querySelector('.compare');
  hero.addEventListener('pointermove', e => {
    const rect = hero.getBoundingClientRect();
    target.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
  });
  hero.addEventListener('pointerleave', () => target.set(0,0));
  function resize() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.35,devicePixelRatio,1450/Math.max(w,h)));
    renderer.setSize(w,h,false);
    // Map the portrait to the camera plane, even when the columns stack.
    const anchor = portrait.getBoundingClientRect();
    const bounds = canvas.getBoundingClientRect();
    const units = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360) / h;
    const stacked = matchMedia('(max-width:760px)').matches;
    const x = anchor.left - bounds.left + anchor.width * (stacked ? .56 : .45);
    const y = anchor.top - bounds.top + anchor.height * (stacked ? .48 : .61);
    const radius = Math.max(anchor.width * .91, anchor.height * .76);
    drop.position.set((x-w/2)*units,(h/2-y)*units,0);
    drop.scale.set(radius*units/2.2,anchor.height*units*.84/2.2,1.02);
    drop.rotation.z=.35;
    renderer.render(scene,camera);
  }
  let active=false, frame=0, previous=0;
  function animate(now) {
    if (!active || reduced.matches || document.hidden) return;
    frame=requestAnimationFrame(animate);
    if (now-previous<32) return;
    uniforms.phase.value+=Math.min(50,now-previous)*.001;
    previous=now;
    uniforms.pull.value.lerp(target,.075);
    key.position.x=-3+uniforms.pull.value.x*2.2;
    key.position.y=4+uniforms.pull.value.y*1.6;
    drop.rotation.z=.35+.11*Math.sin(now*.00021)+uniforms.pull.value.x*.15;
    renderer.render(scene,camera);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(animate);
  }
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => { active=entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  resize();
}
const canvas=document.querySelector('.intro canvas');
const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
if(context) start(canvas,context);
