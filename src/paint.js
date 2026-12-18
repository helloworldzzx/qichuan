import * as T from 'three'
import { SIZE,clamp,mix } from './world.js'
import { BOOK } from './catalog.js'
import { SIGNS } from './mesh.js'

function plaqueAtlas(){
  const c=document.createElement('canvas')
  c.width=320
  c.height=SIGNS.length*84
  const ctx=c.getContext('2d')
  ctx.font='bold 69px KaiTi, STKaiti, serif'
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  SIGNS.forEach((label,i)=>ctx.fillText(label,160,i*84+45))
  return new T.CanvasTexture(c)
}

export function inks() {
  const n=SIZE*16
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d')
  const ao=new T.CanvasTexture(canvas)
  ao.flipY=false
  const lightCanvas=canvas.cloneNode(),pen=lightCanvas.getContext('2d')
  const radiance=new T.CanvasTexture(lightCanvas)
  radiance.flipY=false
  const uni={
    clock:{value:0},
    zone:{value:0},
    gust:{value:0},
    arid:{value:0},
    leafFall:{value:0},
    autumn:{value:0},
    winter:{value:0},
    spring:{value:1},
    night:{value:0},
    gala:{value:0},
    bloomAt:{value:new T.Vector4(0,0,0,0)},
    bloomTint:{value:new T.Vector3()},
    sunset:{value:0},
    survey:{value:0},
    occlusion:{value:ao},
    radiance:{value:radiance},
    plaques:{value:plaqueAtlas()},
    mirroring:{value:0},
    nearRidge:{value:new T.Vector3()}, 
    air:{value:new T.Color(0xbfd8d4)},
    farFog:{value:new T.Vector2(84,132)}
  }
  let shadedResources
  function shade(town,lights,skip){
    const soft=(x,z,w,d,a=.5)=>{
      ctx.save()
      ctx.translate(x*16,z*16)
      ctx.scale(w*16,d*16)
      const g=ctx.createRadialGradient(0,0,.01,0,0,1)
      g.addColorStop(0,'rgba(0,0,0,'+a+')')
      g.addColorStop(.64,'rgba(0,0,0,'+(a*.47)+')')
      g.addColorStop(1,'rgba(0,0,0,0)')
      ctx.fillStyle=g
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    // reindex creates a fresh resource array. A planting adds one soft
    // shadow. Thinning needs a clean ground pass but no new light texture.
    const old=shadedResources
    shadedResources=town.resources
    if(!lights&&old&&old.every((r,i)=>!r||r===town.resources[i])){
      for(let i=0;i<old.length;i++)if(!old[i]&&town.resources[i]==='wood'){
        const {x,z}=town.world.land[i]
        soft(x+.51,z+.5,.878,.832,.65)
      }
      ao.needsUpdate=true
      return
    }
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,n,n)
    for(const t of town.world.land) {
      const r=town.resources[t.z*SIZE+t.x]
      if(r==='wood')soft(t.x+.51,t.z+.5,.878,.832,.65)
      if(r==='stone')soft(t.x+.5,t.z+.5,.772,.714,.57)
    }
    for(const b of town.s.buildings) {
      if(skip?.has(b.id))continue
      const d=BOOK[b.type]
      if(b.type==='road')soft(b.x+.5,b.z+.5,.747,.747,.27)
      else if(d.plant)soft(b.x+.5,b.z+.5,.763,.763,.6)
      else if(!d.path)soft(b.x+b.w/2,b.z+b.d/2,b.w*.785+.24,b.d*.785+.24,d.farm?.325:.68)
    }
    ao.needsUpdate=true
    if(!lights)return
    pen.fillStyle='#000'
    pen.fillRect(0,0,n,n)
    for(const [x,y,z] of lights){
      const radius=16*(.58+Math.min(1.38,y)*.79)
      const g=pen.createRadialGradient(x*16,z*16,0,x*16,z*16,radius)
      g.addColorStop(0,'rgba(255,255,255,.91)')
      g.addColorStop(.32,'rgba(255,255,255,.61)')
      g.addColorStop(.72,'rgba(255,255,255,.14)')
      g.addColorStop(1,'rgba(255,255,255,0)')
      pen.fillStyle=g
      pen.fillRect(x*16-radius,z*16-radius,radius*2,radius*2)
    }
    radiance.needsUpdate=true
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.shadowSide=T.DoubleSide
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uni)
    const vars=`
      varying float vKind;
      varying vec2 vStamp;
      varying vec3 vCoord;
      uniform float clock, leafFall, spring, autumn, winter, night, sunset, gala, survey, mirroring, zone, gust, arid;
      uniform vec3 air,nearRidge;
      uniform vec4 bloomAt;
      uniform vec3 bloomTint;
      uniform sampler2D occlusion;
      uniform sampler2D radiance;
      uniform sampler2D plaques;
    `
    shader.vertexShader='attribute float kind;\n'+vars+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vKind=kind;
        if(kind==1.||kind==4.||kind==5.||kind==11.)transformed.y+=winter*(kind==4.?.062:.041)*smoothstep(.4,.95,normal.y);
        if(kind==18.)transformed.y+=.074*sin(clock*6.+position.x*14.+position.z*11.);
        #ifdef USE_INSTANCING
          if(kind==22.){
            float tail=smoothstep(.008,.21,-position.z);
            float beat=clock*10.7+instanceMatrix[3].x*3.3+instanceMatrix[3].z;
            transformed.x+=tail*.068*sin(beat+position.z*6.);
          }
        #endif
        vStamp=uv;
        #ifdef USE_INSTANCING
          vCoord=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          vCoord=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif
        // Outside the playable square, lower the foreground relief at grazing
        // angles. Use the same displacement for rock, water and vegetation.
        if(nearRidge.z>0.){
          vec2 outside=vCoord.xz-clamp(vCoord.xz,vec2(0.),vec2(${SIZE}.));
          float front=dot(nearRidge.xy,outside);
          if(front>0.){
            float amount=nearRidge.z*smoothstep(.65,6.5,front);
            transformed.y-=(uv.y<-.5?uv.x:max(0.,vCoord.y))*amount;
          }
        }
        if(kind>=15. && kind<17.) {
          vKind=floor(kind);
          float bend=fract(kind);
          float gust=sin(vCoord.x*1.7+vCoord.z+clock*1.52);
          transformed.x+=bend*(.053*gust+.019*sin(vCoord.y*4.+clock*2.7));
          transformed.z+=bend*.038*sin(vCoord.z*2.5+clock*1.24);
        } else if ((kind>=1.9 && kind<3.5)||(kind>7.5&&kind<9.5)) {
          float wind=sin(vCoord.x*1.5+vCoord.z+clock*1.6);
          transformed.x+=(.008+.004*clamp(vCoord.y,0.,1.)+.028*gust)*wind;
          transformed.z+=.006*sin(vCoord.z*3.+clock*1.3);
        }
      `)
    shader.fragmentShader=vars+`
      float fleck(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float ink(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(mirroring>.5 && vCoord.y<-.147)discard;
        vec3 tint=diffuseColor.rgb;
        float k=floor(vKind+.5), brightness=dot(tint,vec3(.22,.68,.10));
        if(k==14. && texture2D(plaques,vStamp).a<.35)discard;
        float grain=fleck(floor(vCoord.xz*94.+vCoord.y*28.));
        float snow=0.;
        if(k==2.||k==8.||k==9.||k==15.){
          if(k!=9. && leafFall>.001 && (leafFall>.998 || ink(vCoord.xz*6.+vCoord.y*2.)<leafFall))discard;
          tint=mix(tint,vec3(.36,.57,.113),spring*winter);
          if(k==8.)tint=mix(vec3(.164,.285,.127)*(.68+brightness*.64),tint,spring);
          float s=ink(vCoord.xz*.62);
          if(k==15.){
            tint*=mix(vec3(1.13,1.08,.94),vec3(.55,.89,1.14),spring);
            tint=mix(tint,vec3(.91,.61,.216)*(.18+brightness),autumn);
          } else tint=mix(tint, mix(vec3(.86,.625,.183),vec3(.94,.263,.112),smoothstep(.3,.74,s))*(brightness+.21),autumn);
          tint=mix(tint,vec3(.141,.164,.124)*(.5+brightness),winter);
          tint*=.921+.084*grain+.071*ink(vCoord.xz*5.+vCoord.y);
          snow=.93;
        }
        if(k==19.){
          float weave=ink(vec2(vCoord.x*4.3,vCoord.z*16.-clock*5.));
          tint+=vec3(.29,.48,.44)*smoothstep(.71,.97,weave);
        }
        if(k==17.){
          float fall=ink(vec2(vCoord.x*19.,vCoord.y*1.4-vCoord.z+clock*5.));
          tint=mix(tint,vec3(.94,1.,1.),smoothstep(.48,.86,fall));
        }
        if(k==3.)snow=.81;
        if(k==4.) {
          float pat=ink(vCoord.xz*2.84)*.083+ink(vCoord.xz*13.)*.065+grain*.057;
          tint*=.89+pat;
          if(zone==2.){
            float sand=ink(vCoord.xz*.72);
            float dune=sin(27.*(vCoord.x*.64+vCoord.z*.38)+sand*5.+2.*sin(vCoord.z*2.));
            float dust=ink(vCoord.xz*vec2(.37,3.)-vec2(clock*1.96,clock*.1));
            tint*=1.+(.046+.036*sand)*dune*max(0.,1.-fwidth(dune)*.52);
            tint+=vec3(.14,.066,.023)*gust*dust;
          }
          tint=mix(tint,tint*vec3(1.28,1.015,.82),autumn);
          snow=.945;
        }
        if(k==1.)snow=.96;
        if(k==11.)snow=.47;
        if(k==5.)snow=.77;
        if(k==4.||k==5.||k==11.) {
          float ao=texture2D(occlusion,vCoord.xz/${SIZE}.0).r;
          tint*=mix(.36+.64*ao,1.,k==4.?0.:.72);
          if(k==4.&&survey>.01){
            vec2 g=abs(fract(vCoord.xz-.5)-.5)/max(fwidth(vCoord.xz),vec2(.0001));
            float edge=1.-clamp(min(g.x,g.y)-.17,0.,1.);
            tint=mix(tint,vec3(.934,.93,.707),edge*.42*survey);
          }
        }
        if(k==0.||k==1.||k==11.)tint*=.962+.072*grain;
        diffuseColor.rgb=tint;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        if(k==4. && vCoord.y>.19 && zone!=2.){
          vec2 p=vec2(vCoord.x*.94+vCoord.z*.58,vCoord.y);
          float seam=ink(p*vec2(2.2,.54)+ink(p*.81));
          float strata=ink(vec2(p.x*.41,p.y*4.3+seam*1.8));
          float moss=smoothstep(.42,.85,wn.y+seam*.34-.18);
          vec3 slate=vec3(.076,.167,.183)*(.58+.72*seam+.4*strata);
          vec3 brush=mix(slate,diffuseColor.rgb*vec3(.87,1.1,.88),moss);
          diffuseColor.rgb=mix(diffuseColor.rgb,brush,smoothstep(.19,1.6,vCoord.y)*.74);
        }
        if(zone==2. && k==4. && vCoord.y>1.){
          float grain=ink(vCoord.xz*1.61);
          float band=.84+.29*ink(vec2(vCoord.y*5.+grain*.4,vCoord.x*.22));
          diffuseColor.rgb*=mix(1.,band,smoothstep(1.,2.65,vCoord.y));
        }
        if(winter>.002 && snow>0.) {
          float flake=clamp((wn.y-.21)*1.98+(grain-.5)*.28,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.91,.987),min(1.,flake*winter*snow*1.14));
        }
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(k==6.)totalEmissiveRadiance+=vec3(1.,.414,.074)*(.10+night*1.82+sunset*.54);
        if(k==7.)totalEmissiveRadiance+=vec3(1.21,.139-.112*gala,.021-.014*gala)*(.34+night*2.1+sunset*.46);
        if(k==19.||k==17.||k==18.)totalEmissiveRadiance+=diffuseColor.rgb*(.21-.13*night);
        if(k==12.)totalEmissiveRadiance+=vec3(.019,.073,.072)*(1.-night*.8);
        if(k==13.)totalEmissiveRadiance+=diffuseColor.rgb;
        if(k==20.)totalEmissiveRadiance+=diffuseColor.rgb*(.085+.82*night);
        if(k==21.)totalEmissiveRadiance+=diffuseColor.rgb*(.045+.28*night);
        if(k==14.)totalEmissiveRadiance+=vec3(.7,.389,.123);
      `)
      .replace('#include <opaque_fragment>',`
        float shade=ink(vCoord.xz*.137+vec2(clock*.024,clock*.014));
        outgoingLight*=.775+.275*smoothstep(.185,.766,shade);
        if(night>.001||sunset>.001){
          float illumination=texture2D(radiance,vCoord.xz/${SIZE}.0).r;
          float low=1.-smoothstep(.23,1.44,vCoord.y);
          outgoingLight+=(diffuseColor.rgb*.987+vec3(.175,.085,.034))*vec3(1.14,.637-.257*gala,.312-.13*gala)*
            illumination*(.107+.91*low)*(night+.425*sunset);
          if(bloomAt.w>.001){
            vec3 delta=bloomAt.xyz-vCoord;
            float distance2=dot(delta,delta);
            float incident=max(0.,dot(wn,delta*inversesqrt(max(.01,distance2))));
            float falloff=1.-smoothstep(6.,141.,distance2);
            outgoingLight+=(diffuseColor.rgb+.045)*bloomTint*bloomAt.w*falloff*(.12+.88*incident);
          }
        }
        outgoingLight+=vec3(.009,.017,.023)*(.58+night);
        if(gala>.5 && zone==0.){
          float luminance=dot(outgoingLight,vec3(.23,.65,.12));
          outgoingLight=outgoingLight*vec3(1.09,.867,.924)+vec3(.043,.002,.006)
            +vec3(.17,.004,.012)*luminance;
        }
        if(zone==2.)outgoingLight=mix(outgoingLight,vec3(.93,.47,.15)*(1.-night*.89),gust*.155+arid*.051);
        if(zone==1. && gust>.8)outgoingLight*=vec3(.82,.9,.99);
        if(k==4.||k==3.||k==1.){
          float ridge=max(max(-vCoord.x,-vCoord.z),max(vCoord.x-${SIZE}.0,vCoord.z-${SIZE}.0));
          vec3 veil=mix(air*air,vec3(.225,.383,.398)*(.99-.86*night),.51);
          if(zone==2.)veil=mix(air*air,vec3(.93,.53,.29)*(.96-.91*night),.46);
          outgoingLight=mix(outgoingLight,veil,smoothstep(10.,48.,ridge)*.69);
        }
        #include <opaque_fragment>
      `)
  }
  const water=new T.ShaderMaterial({
    uniforms:{...uni,mirror:{value:null},mirrorVP:{value:new T.Matrix4()},quality:{value:1}},
    side:T.DoubleSide,
    vertexShader:`
      attribute float kind;
      varying float shore, depth;
      varying vec3 wPos;
      varying vec4 ref;
      uniform mat4 mirrorVP;
      void main(){
        wPos=position;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        depth=-mv.z;
        gl_Position=projectionMatrix*mv;
        ref=mirrorVP*vec4(position,1.);
        shore=kind;
      }`,
    fragmentShader:`
      varying float shore,depth;
      varying vec3 wPos;
      varying vec4 ref;
      uniform float clock,night,quality,winter,sunset,gala,zone,gust;
      uniform vec4 bloomAt;
      uniform vec3 bloomTint;
      uniform vec3 air;
      uniform vec2 farFog;
      uniform sampler2D mirror;
      float hash(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        float t=clock*(zone==1.?.48+.33*gust:zone==2.?.24:.42);
        vec2 p=wPos.xz;
        float flow=noise(p*vec2(.91,4.8)-vec2(.093,t));
        float rip=noise(p*vec2(1.63,12.6)+flow-vec2(t*.31,t*.9));
        float stream=flow*.64+rip*.36;
        vec2 q=ref.xy/ref.w*.5+.5;
        q+=vec2(rip-.5,flow-.5)*vec2(.008,.018);
        float shallow=1.-smoothstep(-.14,1.37,shore+.18*flow);
        vec3 deep=vec3(.025,.224,.285);
        vec3 light=vec3(.215,.529,.438);
        if(zone==1.){
          shallow=1.-smoothstep(.28,6.5,shore+.8*flow);
          deep=mix(vec3(.008,.24,.388),vec3(.007,.093,.259),smoothstep(4.,15.,shore));
          light=vec3(.126,.736,.622);
        }
        if(zone==2.){
          shallow=1.-smoothstep(.08,2.4,shore+.21*flow);
          deep=vec3(.006,.305,.324);
          light=vec3(.112,.683,.48);
        }
        vec3 color=mix(deep,light,shallow);
        color+=vec3(.056,.135,.141)*(stream-.22)+noise(p*.64)*vec3(.012,.05,.045);
        color=mix(color,vec3(.28,.51,.581),winter*.55);
        color=mix(color,vec3(.131,.269,.322)+color*.25,sunset*.61);
        color*=1.-night*.81;
        if(quality>.5){
          vec3 refl=texture2D(mirror,q).rgb;
          color=mix(color,refl*vec3(.685,.872,.92),(zone==1.?.28:zone==2.?.234:.405)-.06*shallow);
        }
        float glint=smoothstep(.737,.863,stream)*(.39+.56*rip);
        float edge=1.-smoothstep(.022,.091,abs(shore+.117*(stream-.6)-.127));
        float foam=smoothstep(.13,.62,rip)*edge*.45;
        if(zone==1.){
          // Two moving, interrupted surf lines follow the actual beach and
          // islands. The deeper water stays blue even in a wide overview.
          float swell=shore*(.79-.19*gust)+t*.37+.22*flow+.13*rip;
          float crest=1.-smoothstep(.015,.129+.032*gust,abs(fract(swell)-.5));
          foam+=crest*(1.-smoothstep(.21,2.83+gust*1.3,shore))*smoothstep(.19,.63,rip)*.68;
          foam+=smoothstep(.68,.87,stream)*gust*.34;
          color*=mix(vec3(1.),vec3(.91,.65,.72),max(0.,gust-.26));
        }
        color+=vec3(.67,.91,.904)*(glint+foam)*(1.-.83*night);
        if(zone==0.)color+=gala*(vec3(.05,.002,.004)+vec3(.18,.006,.003)*glint-color*vec3(.0,.114,.139));
        if(bloomAt.w>.001)color+=bloomTint*bloomAt.w*(.032+.239*glint)*
          (1.-smoothstep(1.,11.,distance(bloomAt.xz,p)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,air,smoothstep(farFog.x,farFog.y,depth));
      }`
  })
  return {mat,water,uni,shade}
}
