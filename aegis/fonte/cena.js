/* O núcleo do AW Aegis em 3D: um reator blindado com o símbolo AW lá dentro, em anéis de metal como um giroscópio.
   Cada anel é um site e cada barra uma verificação verdadeira; os módulos no anel de fora são as apps.
   Os painéis da página saem daqui: lanca() abre a blindagem e manda luz do núcleo até um ponto do ecrã. */
import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

const LUZ = new T.Color("#4fc3ff"), MAL = new T.Color("#ff4a4a"), AMBAR = new T.Color("#ffb347"), CINZA = new T.Color("#5f7bab"), BR = new T.Color("#e8f6ff");
/* AW: contorno das letras do logótipo (Schibsted Grotesk 900, o tipo de letra do site) */
const LETRAS = [[["m", 0.0, 0.0], ["l", 0.248, 0.7031], ["l", 0.5215, 0.7031], ["l", 0.7686, 0.0], ["l", 0.5527, 0.0], ["l", 0.3838, 0.5796], ["l", 0.2158, 0.0], ["c"], ["m", 0.1953, 0.1621], ["l", 0.1953, 0.3213], ["l", 0.5713, 0.3213], ["l", 0.5713, 0.1621], ["c"]], [["m", 0.875, 0.0], ["l", 0.7051, 0.7031], ["l", 0.9258, 0.7031], ["l", 1.0114, 0.184], ["l", 1.1021, 0.7031], ["l", 1.3555, 0.7031], ["l", 1.4461, 0.184], ["l", 1.5317, 0.7031], ["l", 1.7524, 0.7031], ["l", 1.5825, 0.0], ["l", 1.3135, 0.0], ["l", 1.229, 0.506], ["l", 1.144, 0.0], ["c"]]];
const N = 144, TAU = Math.PI * 2, amortece = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* luz que se soma, sem mexer na transparência da tela */
const SOMA = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const RUIDO = `float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/* ---- peças torneadas: um perfil (raio, altura) que dá a volta toda, com as arestas vivas ---- */
function torneia(pts, seg, lisas = []) {
  const pos = [], nor = [], uv = [], id = [[], []]; let k = 0;
  pts.forEach((p, j) => {
    const q = pts[(j + 1) % pts.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 1e-6) return; const nx = dz / l, nz = -dx / l;
    for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); for (const [r, v] of [[p, 0], [q, 1]]) { pos.push(r[0] * c, r[0] * s, r[1]); nor.push(nx * c, nx * s, nz); uv.push(1 - i / seg, 1 - v); } }
    const d = id[lisas.includes(j) ? 1 : 0]; for (let i = 0; i < seg; i++) { const a = k + i * 2; d.push(a, a + 2, a + 3, a, a + 3, a + 1); } k += (seg + 1) * 2;
  });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex([...id[0], ...id[1]]); g.addGroup(0, id[0].length, 0); g.addGroup(id[0].length, id[1].length, 1); return g;
}
/* secção de um aro: r0 a r1 de raio, h de altura, com chanfro b */
const seccao = (r0, r1, h, b) => [[r0 + b, -h / 2], [r1 - b, -h / 2], [r1, -h / 2 + b], [r1, h / 2 - b], [r1 - b, h / 2], [r0 + b, h / 2], [r0, h / 2 - b], [r0, -h / 2 + b]];

/* ---- texturas desenhadas aqui: metal escovado e escalas gravadas ---- */
function tela2(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
function escovado() {
  const c = tela2(512, 256, (x, w, h) => { x.fillStyle = "#c4c4c4"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 120 + Math.random() * 135 | 0, l = 30 + Math.random() * 260, px = Math.random() * w, y = Math.random() * h; x.fillStyle = `rgba(${v},${v},${v},.16)`; x.fillRect(px, y, l, 1); x.fillRect(px - w, y, l, 1); }
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(255,255,255,${.1 + Math.random() * .25})`; x.lineWidth = .6; const px = Math.random() * w, y = Math.random() * h; x.beginPath(); x.moveTo(px, y); x.lineTo(px + 20 + Math.random() * 60, y + (Math.random() - .5) * 30); x.stroke(); } });
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
/* escala gravada a toda a volta: um traço por grau, números de 10 em 10 */
function escala(w, h, { fundo, tinta, passo = 10, meio = 5, total = 360, letra = .42, texto = n => String(n) }) {
  const c = tela2(w, h, (x) => { x.fillStyle = fundo; x.fillRect(0, 0, w, h); x.fillStyle = tinta; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `600 ${h * letra}px "Geist Mono",ui-monospace,monospace`;
    for (let i = 0; i < total; i++) { const px = (i + .5) / total * w, g = i % passo === 0, m = i % meio === 0, a = g ? .4 : m ? .3 : .17; x.fillRect(px - (g ? 1.6 : .8) * w / 8192, h - h * a, (g ? 3.2 : 1.6) * w / 8192, h * a); if (g) x.fillText(texto(i), px, h * .3); } });
  const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t;
}

/* ---- blindagem: placas hexagonais sobre uma esfera, abertas à frente para se ver o símbolo ---- */
const ABERTA = T.MathUtils.degToRad(45);
function blindagem(freq) {
  const g0 = new T.IcosahedronGeometry(1, freq).attributes.position, vs = new Map(), ch = v => v.toArray().map(n => Math.round(n * 1e4)).join();
  for (let i = 0; i < g0.count; i += 3) { const t = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(g0, i + k)), c = t[0].clone().add(t[1]).add(t[2]).normalize(); t.forEach(v => { const k = ch(v); if (!vs.has(k)) vs.set(k, { n: v.clone().normalize(), f: [] }); vs.get(k).f.push(c); }); }
  const P = [], C = [], S = [], U = [], K = [], ez = new T.Vector3(0, 0, 1);
  for (const { n, f } of vs.values()) {
    const ang = n.angleTo(ez); if (ang < ABERTA + .1) continue;
    const e1 = new T.Vector3(0, 1, 0).cross(n).normalize(), e2 = n.clone().cross(e1), s = Math.random();
    const b = f.map(c => { const k = 1 / c.dot(n); return [c.dot(e1) * k, c.dot(e2) * k]; }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])), L = b.length;
    /* camadas: [quanto da célula, altura, escurecer] */
    const alto = 1 + (s > .72 ? .018 : 0), cam = [[.9, .9, .18], [.95, alto - .022, .45], [.905, alto, 1], [.74, alto, 1], [.7, alto - .014, .5], [.0, alto - .014, .8]];
    const pt = (i, c) => new T.Vector3().addScaledVector(n, c[1]).addScaledVector(e1, b[i % L][0] * c[0] * c[1]).addScaledVector(e2, b[i % L][1] * c[0] * c[1]);
    const poe = (i, c) => { P.push(...pt(i, c)); C.push(...n); S.push(s); U.push(b[i % L][0] * c[0], b[i % L][1] * c[0]); K.push(c[2]); };
    for (let k = 0; k < cam.length - 1; k++) for (let i = 0; i < L; i++) { const a = cam[k], d = cam[k + 1]; poe(i, a); poe(i + 1, a); poe(i + 1, d); if (d[0] > 0) { poe(i, a); poe(i + 1, d); poe(i, d); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("c", new T.Float32BufferAttribute(C, 3)); g.setAttribute("s", new T.Float32BufferAttribute(S, 1)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("k", new T.Float32BufferAttribute(K, 1)); g.computeVertexNormals(); return g;
}

export function montar(tela, vaga, { parado = false, aoTocar = () => {} } = {}) {
  const pequeno = innerWidth < 760;
  const rd = new T.WebGLRenderer({ canvas: tela, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  rd.setClearColor(0, 0); rd.autoClear = false; rd.shadowMap.enabled = !pequeno; rd.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .5, 40);

  /* estúdio: painéis de luz à volta, que são o que se vê refletido no metal */
  const est = new T.Scene(); est.background = new T.Color("#070b14");
  const painel = (cor, f, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); est.add(m); };
  painel("#dcecff", 5, 0, 7.6, 1.4, 9, 2); painel("#cfe4ff", 4, 7.2, 2.4, 2.4, 1.1, 7); painel("#a8c4ff", 5, -7, .5, 2, 1.1, 7); painel("#5f86ff", 2.4, 0, -7, 1, 8, 1.2); painel("#bcd8ff", 3, 3, 1, -7, 6, 1.6); painel("#dbe6f7", 1.25, -1.5, 3.4, 8, 12, 3.2); painel("#8fa6cc", .5, 0, -3, 8, 14, 3);
  const pm = new T.PMREMGenerator(rd); cena.environment = pm.fromScene(est, .012).texture; cena.environmentIntensity = .85;
  const chave = new T.DirectionalLight("#e3f0ff", 3); chave.position.set(5, 6.6, 2); cena.add(chave);
  if (!pequeno) { chave.castShadow = true; chave.shadow.mapSize.set(1536, 1536); Object.assign(chave.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 3, far: 14 }); chave.shadow.bias = -.0006; chave.shadow.normalBias = .012; chave.shadow.radius = 3; }
  const contra = new T.DirectionalLight("#6f93ff", 1.1); contra.position.set(-6, -2.5, -3); cena.add(contra);
  const luzNucleo = new T.PointLight(LUZ, 2, 6, 2); luzNucleo.position.z = -1.6; cena.add(luzNucleo);

  const U = { t: { value: 0 }, voz: { value: 0 }, cor: { value: LUZ.clone() }, px: { value: 1 }, onda: { value: 9 }, entra: { value: parado ? 1 : 0 }, abr: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 1, 0)) }, brilho: { value: .5 } };
  const esc = escovado(), rep = (u, v) => { const t = esc.clone(); t.repeat.set(u, v); t.needsUpdate = true; return t; };
  const metal = (o) => new T.MeshStandardMaterial({ metalness: 1, roughness: .42, roughnessMap: rep(14, 1), bumpMap: rep(14, 1), bumpScale: .35, ...o });
  const aco = metal({ color: "#a9b9d2" }), titanio = metal({ color: "#5a6b88", roughness: .5 }), preto = metal({ color: "#1c2740", roughness: .55 }), azul = metal({ color: "#2a50c8", roughness: .4 });
  const liso = new T.MeshStandardMaterial({ color: "#c9d6ea", metalness: 1, roughness: .2 }), luzinha = new T.MeshBasicMaterial({ color: LUZ.clone().multiplyScalar(1.7) });
  const sombra = (m, faz = true) => { m.castShadow = faz; m.receiveShadow = true; return m; };

  /* ================= núcleo ================= */
  const nucleo = new T.Group(), CORPO = 1.42; cena.add(nucleo); const corpo = new T.Group(); nucleo.add(corpo);
  const mPlaca = new T.MeshStandardMaterial({ color: "#9aa9c4", metalness: 1, roughness: .44, roughnessMap: rep(1.6, 1.6), bumpMap: rep(1.6, 1.6), bumpScale: .5 });
  mPlaca.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
      attribute vec3 c;attribute float s,k;uniform float t,voz,onda,entra;uniform vec4 abr[4];varying float vK,vS,vA;varying vec2 vP;`)
      .replace("#include <begin_vertex>", `float ab=0.;for(int i=0;i<4;i++)ab+=abr[i].w*smoothstep(.62,.97,dot(c,abr[i].xyz));ab=min(ab,1.);
      float ang=acos(clamp(c.z,-1.,1.)),on=exp(-pow((onda*3.6-ang)/.22,2.));
      float sobe=.008+.008*sin(t*.9+s*6.283)+.035*voz*(.4+s)+.05*on+.2*ab+(1.-entra)*(1.2+s*2.4);
      vec3 transformed=position+c*sobe;vK=k;vS=s;vA=ab+on*.6;vP=uv;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vK,vS,vA;varying vec2 vP;uniform vec3 cor;uniform float t,voz;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=vK*(.62+.55*fract(vS*7.3));if(vS>.8)diffuseColor.rgb*=vec3(.42,.6,1.25);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance+=cor*(1.-smoothstep(.2,.5,vK))*(.05+vA*1.6+voz*.5);
      if(vS>.34&&vS<.52){vec2 q=abs(vP-vec2(0.,-.045));float l=(1.-smoothstep(.034,.037,q.x))*(1.-smoothstep(.0045,.0065,q.y));totalEmissiveRadiance+=cor*l*(1.3+.9*sin(t*1.7+vS*90.));}`); };
  const placasN = sombra(new T.Mesh(blindagem(3), mPlaca)); placasN.frustumCulled = false; corpo.add(placasN);

  /* energia lá dentro: vê-se pelas juntas da blindagem e à volta do símbolo */
  const energiaM = new T.Mesh(new T.SphereGeometry(.89, 64, 48), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, defines: { PASSOS: pequeno ? 9 : 18 },
    vertexShader: `varying vec3 p,o;void main(){p=position;o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t,voz,entra;uniform vec3 cor;varying vec3 p,o;${RUIDO}
    float fil(vec3 q){float a=0.,w=.55;for(int i=0;i<3;i++){a+=w*(1.-abs(2.*ru(q)-1.));q=q*2.03+7.1;w*=.5;}return a;}
    void main(){vec3 d=normalize(p-o);float b=2.*dot(p,d);vec3 e=p-d*b,q=e;float st=b/float(PASSOS),lu=0.,den=0.;q+=d*st*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);
      for(int i=0;i<PASSOS;i++){float r=length(q)/.89,ca=smoothstep(.5,.86,r)*(1.-smoothstep(.97,1.,r));vec3 w=q;float a=t*.22+r*1.7;w.xy*=mat2(cos(a),-sin(a),sin(a),cos(a));
        float f=fil(w*2.9+vec3(0.,0.,t*.18));f=smoothstep(.56,.95,f);lu+=f*ca*st;den+=ca*st;q+=d*st;}
      float eixo=length(e.xy)/.89,frente=smoothstep(.3,.75,e.z);
      float escuro=mix(1.,smoothstep(.50,1.,eixo),frente);
      vec3 c=mix(cor*.75,vec3(.86,.96,1.),clamp(lu*1.5-.25,0.,1.))*lu*(1.9+3.*voz);c+=cor*den*.05;c+=cor*pow(eixo,9.)*.5;
      c=c*mix(.10,1.,escuro)+vec3(.004,.012,.04);gl_FragColor=vec4(c*entra,1.);}` })); corpo.add(energiaM);

  /* bocal: três aros maquinados à volta da abertura */
  const bR = Math.sin(ABERTA), bZ = Math.cos(ABERTA), bocal = new T.Group(); bocal.position.z = bZ; corpo.add(bocal);
  const tEsc = escala(pequeno ? 4096 : 8192, pequeno ? 64 : 128, { fundo: "#ffffff", tinta: "#0d1730" });
  const grava = (o = {}) => new T.MeshStandardMaterial({ color: "#aebcd4", metalness: 1, roughness: .4, map: tEsc, ...o });
  const poeAro = (g, m, z = 0, pai = bocal) => { const a = sombra(new T.Mesh(g, m)); a.position.z = z; pai.add(a); return a; };
  poeAro(torneia(seccao(bR + .025, bR + .13, .12, .02), 160), [aco, aco], .005);
  poeAro(torneia(seccao(bR - .045, bR + .028, .1, .012), 160), [preto, preto], -.005);
  const aroLuz = new T.Mesh(torneia(seccao(bR + .022, bR + .034, .012, .002), 160), new T.MeshBasicMaterial({ color: LUZ })); aroLuz.position.z = .062; bocal.add(aroLuz);
  const aroGira = poeAro(torneia(seccao(bR - .1, bR - .05, .05, .008), 160), [titanio, titanio], -.03);
  const dentes = new T.InstancedMesh(new T.BoxGeometry(.03, .013, .03), aco, 48), o3 = new T.Object3D(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; o3.position.set(Math.cos(a) * (bR - .105), Math.sin(a) * (bR - .105), 0); o3.rotation.z = a; o3.updateMatrix(); dentes.setMatrixAt(i, o3.matrix); } aroGira.add(dentes);
  /* parafusos com cabeça sextavada */
  function parafusos(pai, n, r, z, tam, fase = 0) { const g = new T.CylinderGeometry(tam, tam, tam * .8, 20); g.rotateX(Math.PI / 2); const f = new T.CylinderGeometry(tam * .52, tam * .52, tam * .84, 6); f.rotateX(Math.PI / 2); const m = [new T.InstancedMesh(g, liso, n), new T.InstancedMesh(f, preto, n)]; for (let i = 0; i < n; i++) { const a = (i + fase) / n * TAU; o3.position.set(Math.cos(a) * r, Math.sin(a) * r, z); o3.rotation.set(0, 0, a); o3.scale.setScalar(1); o3.updateMatrix(); m.forEach(k => k.setMatrixAt(i, o3.matrix)); } pai.add(...m); }
  parafusos(bocal, 16, bR + .092, .066, .013, .5);

  /* o símbolo: AW em metal, com os lados no azul da marca */
  const formas = LETRAS.flatMap(l => { const sp = new T.ShapePath(); for (const c of l) { const [o, ...p] = c; if (o === "m") sp.moveTo(p[0], p[1]); else if (o === "l") sp.lineTo(p[0], p[1]); } return sp.toShapes(false); });
  const gAW = new T.ExtrudeGeometry(formas, { depth: .17, bevelEnabled: true, bevelThickness: .022, bevelSize: .008, bevelSegments: 5 }); gAW.center(); gAW.computeBoundingBox(); const largo = gAW.boundingBox.max.x * 2, AWL = 1.06;
  const frente = new T.MeshStandardMaterial({ color: "#dfe8f6", metalness: .75, roughness: .36, emissive: "#cfe6ff", emissiveIntensity: .1, roughnessMap: rep(1.2, 1.2) }), lado = new T.MeshStandardMaterial({ color: "#3a62ff", metalness: .8, roughness: .28, emissive: "#2547f5", emissiveIntensity: .5 });
  const simbolo = new T.Mesh(gAW, [frente, lado]); simbolo.position.z = .5; corpo.add(simbolo);

  /* vidro por cima: reflexos do estúdio e um fio de cor na borda */
  const vidro = new T.Mesh(new T.SphereGeometry(.985, 64, 24, 0, TAU, 0, ABERTA - .03).rotateX(Math.PI / 2), new T.ShaderMaterial({ uniforms: U, ...SOMA,
    vertexShader: `varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 cor;uniform float entra;varying vec3 n,v;float jan(vec2 p,vec2 c,vec2 s,float m){vec2 q=abs(p-c)-s;return (1.-smoothstep(-m,m,q.x))*(1.-smoothstep(-m,m,q.y));}
    void main(){vec3 N=normalize(n),r=reflect(normalize(v),N);float f=pow(1.-abs(dot(N,normalize(v))),3.);vec2 p=r.xy/(1.+max(r.z,-.6));
      float l=jan(p,vec2(.02,.66),vec2(.34,.055),.03)*.3+jan(p,vec2(.02,.55),vec2(.34,.012),.01)*.16+jan(p,vec2(.72,.2),vec2(.02,.2),.02)*.22+jan(p,vec2(-.68,-.1),vec2(.03,.26),.03)*.2;
      vec3 c=vec3(.85,.94,1.)*l+mix(cor,vec3(.6,.5,1.),.35)*f*.8;gl_FragColor=vec4(c*entra,1.);}` })); vidro.renderOrder = 5; corpo.add(vidro);

  /* ================= armação de fora ================= */
  const RA = 2.5, armacao = new T.Group(), horizonte = new T.Group(), meridiano = new T.Group(), disco = new T.Group(); meridiano.add(disco); cena.add(armacao); armacao.add(horizonte, meridiano);
  disco.add(sombra(new T.Mesh(torneia(seccao(RA + .1, RA + .245, .1, .014), 256, [4]), [aco, grava({ map: tEsc })])));
  disco.add(sombra(new T.Mesh(torneia(seccao(RA + .08, RA + .104, .15, .008), 256), [preto, preto]))); parafusos(disco, 24, RA + .092, .078, .009);
  const fitaLuz = new T.Mesh(torneia(seccao(RA + .076, RA + .082, .02, .002), 256), new T.MeshBasicMaterial({ color: LUZ })); disco.add(fitaLuz);
  const tH = escala(pequeno ? 4096 : 8192, 128, { fundo: "#1d2a47", tinta: "#d6e8ff", passo: 15, meio: 5 });
  horizonte.add(sombra(new T.Mesh(torneia(seccao(RA - .055, RA + .015, .19, .016), 256, [2]), [titanio, new T.MeshStandardMaterial({ color: "#ffffff", metalness: .75, roughness: .42, map: tH, emissiveMap: tH, emissive: "#9cc8ff", emissiveIntensity: .12 })])));
  for (const z of [.1, -.1]) { const a = sombra(new T.Mesh(torneia(seccao(RA - .07, RA + .03, .022, .006), 256), [aco, aco])); a.position.z = z; horizonte.add(a); }
  horizonte.rotation.x = Math.PI / 2;
  /* mancais: onde um anel assenta no outro */
  for (const k of [0, 1]) { const g = new T.Group(); g.rotation.z = k * Math.PI; const peca = (g0, m, x) => { const p = sombra(new T.Mesh(g0.rotateZ(Math.PI / 2), m)); p.position.x = x; g.add(p); };
    peca(new T.CylinderGeometry(.105, .125, .07, 40), aco, RA + .06); peca(new T.CylinderGeometry(.075, .075, .12, 40), preto, RA + .1); peca(new T.CylinderGeometry(.13, .13, .05, 40), titanio, RA + .27); peca(new T.CylinderGeometry(.09, .1, .06, 40), aco, RA + .32); peca(new T.CylinderGeometry(.045, .045, .03, 6), preto, RA + .345); const l = new T.Mesh(new T.TorusGeometry(.108, .006, 8, 48).rotateY(Math.PI / 2), luzinha); l.position.x = RA + .297; g.add(l); armacao.add(g); }

  /* pó, só para dar profundidade */
  const pz = new Float32Array(300 * 3); for (let i = 0; i < 300; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(3.4 + Math.random() * 5); pz.set([v.x, v.y, Math.min(4, v.z)], i * 3); }
  const po = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pz, 3)), new T.PointsMaterial({ color: "#7fa8e8", size: .016, opacity: .4, ...SOMA }));

  /* ================= anéis dos sites ================= */
  const dentro = new T.Group(); cena.add(dentro);
  let aneis = [], placas = [], alvos = [], escolhido = null, geral = "espera";
  const caixa = new T.BoxGeometry(1, 1, 1); caixa.translate(.5, 0, 0); const cc = new T.Color(), ez = new T.Vector3(0, 0, 1), invis = new T.MeshBasicMaterial({ visible: false });
  function fazAnel(id, i, n) {
    /* cada anel inclina-se o que pode sem passar à frente do símbolo */
    const g = new T.Group(), r = 1.74 + (n > 1 ? i / (n - 1) : .4) * .5, inc = Math.acos(1.3 / r) * .98, az = 2.35 + (i - (n - 1) / 2) * .16; g.quaternion.setFromUnitVectors(ez, new T.Vector3(Math.sin(inc) * Math.cos(az), Math.sin(inc) * Math.sin(az), Math.cos(inc)));
    const barras = new T.InstancedMesh(caixa, new T.MeshBasicMaterial(), N); barras.frustumCulled = false; barras.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    const e = Math.min(.05, .2 / n), aro = sombra(new T.Mesh(torneia(seccao(r - e, r, .085, .009), 220), [titanio, titanio])), calha = sombra(new T.Mesh(torneia(seccao(r - .004, r + .006, .05, .002), 220), preto), false);
    const fino = new T.Mesh(torneia(seccao(r - e - .004, r - e + .002, .012, .001), 200), new T.MeshBasicMaterial({ color: LUZ }));
    const conta = new T.Group(), cab = sombra(new T.Mesh(new T.BoxGeometry(e + .05, .11, .12), azul)), led = new T.Mesh(new T.SphereGeometry(.026, 20, 14), new T.MeshBasicMaterial({ color: BR })); led.position.set(.045, 0, 0); conta.add(cab, led);
    const toque = new T.Mesh(new T.TorusGeometry(r + .05, .11, 6, 90), invis); toque.userData.id = id;
    const giro = new T.Group(); giro.add(barras, aro, calha, fino, conta, toque); g.add(giro); dentro.add(g); alvos.push(toque);
    return { id, g, giro, r, e, barras, fino, conta, led, vel: (i % 2 ? -1 : 1) * (.05 + .014 * i), alfa: 1, v: new Float32Array(N), alvo: new Float32Array(N), est: new Uint8Array(N), ok: true };
  }
  function pintaAnel(a, e, velho) {
    for (let i = 0; i < N; i++) {
      const idade = (N - 1 - i) / N, ang = -idade * TAU * .965 - .05, k = Math.max(0, Math.min(1, e * 2 - idade)), c = a.est[i] ? Math.max(.004, a.v[i] * k) : .004;
      o3.position.set(Math.cos(ang) * (a.r + .006), Math.sin(ang) * (a.r + .006), 0); o3.rotation.set(0, 0, ang); o3.scale.set(c, a.est[i] ? .013 : .006, a.est[i] ? .03 : .012); o3.updateMatrix(); a.barras.setMatrixAt(i, o3.matrix);
      cc.copy(!a.est[i] || velho ? CINZA : a.est[i] === 2 ? MAL : LUZ).multiplyScalar((a.est[i] ? 1.35 - 1.05 * idade : .2) * (.12 + .88 * a.alfa)); a.barras.setColorAt(i, cc);
    }
    o3.scale.setScalar(1); a.barras.instanceMatrix.needsUpdate = a.barras.instanceColor.needsUpdate = true; a.conta.position.set(a.r - a.e / 2, 0, 0);
  }

  /* ---- módulos das apps, presos ao anel de fora ---- */
  const hex = (r) => { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return s; };
  const extr = (s, d, b) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
  const moldura = hex(.185); moldura.holes.push(new T.Path(hex(.142).getPoints().reverse())); const gMol = extr(moldura, .06, .01), gVid = extr(hex(.142), .02, .004), gCor = extr(hex(.165), .05, .012); gCor.translate(0, 0, -.06);
  const risco = (pts) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], .05)), false, "catmullrom", 0), 24, .0125, 8);
  const gCerto = risco([[-.07, .005], [-.02, -.05], [.075, .055]]), gErrado = risco([[0, .07], [0, 0], [0, -.07]]), orbita = new T.Group(); armacao.add(orbita);
  function fazPlaca(id, i, n) {
    const g = new T.Group(), a = i / n * TAU + .3, vid = new T.Mesh(gVid, new T.MeshStandardMaterial({ color: "#0c2150", metalness: .3, roughness: .12, emissive: LUZ, emissiveIntensity: .12 })), sinal = new T.Mesh(gCerto, new T.MeshBasicMaterial({ color: LUZ }));
    const toque = new T.Mesh(new T.SphereGeometry(.27, 10, 8), invis); toque.userData.id = id; alvos.push(toque);
    const pe = sombra(new T.Mesh(new T.CylinderGeometry(.022, .03, .16, 16), aco)); pe.position.set(Math.cos(a) * RA, .17, Math.sin(a) * RA); orbita.add(pe);
    g.position.set(Math.cos(a) * RA, .4, Math.sin(a) * RA); g.add(sombra(new T.Mesh(gMol, aco)), sombra(new T.Mesh(gCor, titanio)), vid, sinal, toque); orbita.add(g); return { id, g, pe, vid, sinal, esc: 1, ok: true };
  }
  function limpa() { for (const a of aneis) { a.g.removeFromParent(); a.barras.dispose(); } for (const p of placas) { p.g.removeFromParent(); p.pe.removeFromParent(); } aneis = []; placas = []; alvos = []; }

  /* ================= o que sai do núcleo: fitas de luz com faíscas ================= */
  const frenteF = new T.Scene(), NR = 72, SEG = 40, gr = new T.InstancedBufferGeometry(), ru = new Float32Array((SEG + 1) * 2 * 3), ri = []; for (let i = 0; i <= SEG; i++) { ru.set([i / SEG, -1, 0, i / SEG, 1, 0], i * 6); if (i < SEG) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  gr.setAttribute("position", new T.BufferAttribute(ru, 3)); gr.setIndex(ri); const at = ["ra", "rb", "rc", "rd"].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(NR * 4), 4); gr.setAttribute(n, a); return a; }); at[3].array.fill(-99); gr.instanceCount = NR;
  const fitas = new T.Mesh(gr, new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, ...SOMA, depthTest: false,
    vertexShader: `uniform float t;attribute vec4 ra,rb,rc,rd;varying float a,q,l;vec3 bz(float e){float i=1.-e;return i*i*ra.xyz+2.*i*e*rb.xyz+e*e*rc.xyz;}
    void main(){float h=(t-rd.x)/rd.y;q=position.y;a=0.;l=position.x;if(h<0.||h>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float k=h*1.5-(1.-position.x)*.5,e=clamp(k,0.,1.);e=e*e*(3.-2.*e);vec4 m=viewMatrix*vec4(bz(e),1.),m2=viewMatrix*vec4(bz(min(1.,e+.02)),1.),m0=viewMatrix*vec4(bz(max(0.,e-.02)),1.);
      vec2 d=m2.xy-m0.xy;d=length(d)>1e-5?normalize(d):vec2(1.,0.);m.xy+=vec2(-d.y,d.x)*q*rd.z*4.2*(.2+.8*position.x)*(1.-.75*smoothstep(.9,1.,position.x));a=pow(position.x,1.8)*smoothstep(0.,.08,h)*(1.-smoothstep(.72,1.,h));gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 cor;varying float a,q,l;void main(){float n=exp(-q*q*70.),g=exp(-q*q*5.)*(1.-abs(q))*(1.-abs(q));vec3 c=(mix(cor,vec3(.93,.98,1.),.7)*n*1.1+cor*g*.3)*a;gl_FragColor=vec4(pow(c,vec3(.4545))*smoothstep(0.,.05,a),1.);}` })); fitas.frustumCulled = false; fitas.renderOrder = 8; frenteF.add(fitas);
  const NF = pequeno ? 500 : 1000, fPos = new Float32Array(NF * 3), fA = new Float32Array(NF), gf = new T.BufferGeometry(); gf.setAttribute("position", new T.BufferAttribute(fPos, 3)); gf.setAttribute("a", new T.BufferAttribute(fA, 1));
  const fluxo = new T.Points(gf, new T.ShaderMaterial({ uniforms: U, ...SOMA, depthTest: false,
    vertexShader: `uniform float px;attribute float a;varying float b;void main(){b=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(1.+1.9*a)*(6./-m.z);}`,
    fragmentShader: `uniform vec3 cor;varying float b;void main(){if(b<.004)discard;float r=smoothstep(.5,.08,length(gl_PointCoord-.5));gl_FragColor=vec4(pow(mix(cor,vec3(.9,.97,1.),b*.6),vec3(.4545))*r*b,1.);}` })); fluxo.frustumCulled = false; fluxo.renderOrder = 9; frenteF.add(fluxo);
  const graos = Array.from({ length: NF }, () => null); let prox = 0, proxF = 0, proxA = 0;
  const v3 = new T.Vector3(), v4 = new T.Vector3(), qn = new T.Quaternion(), abre = Array.from({ length: 4 }, () => ({ d: new T.Vector3(0, 0, 1), f: 0, a: 0, t: 0 }));
  const noEcra = (x, y) => { const b = tela.getBoundingClientRect(); v3.set((x - b.left) / b.width * 2 - 1, -((y - b.top) / b.height * 2 - 1), .5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(v3, -cam.position.z / v3.z); };
  function escotilha(dir, forca, atraso, dura) { const a = abre[proxA]; proxA = (proxA + 1) % 4; a.d.copy(dir); a.f = forca; a.t = -atraso; a.dur = dura; }
  function lanca(x, y, { quantos = 90, dura = 1, atraso = 0 } = {}) {
    if (parado || !W) return; const fim = noEcra(x, y), dir = fim.clone().normalize(), lado = new T.Vector3(-dir.y, dir.x, 0), jeito = Math.random() < .5 ? -1 : 1;
    const curva = () => jeito * (.18 + Math.random() * .4), nasce = (e) => dir.clone().multiplyScalar(.95).addScaledVector(lado, (Math.random() - .5) * e).add(v4.set(0, 0, (Math.random() - .2) * e * .7)).setLength(1.12);
    const nf = Math.max(1, Math.min(3, Math.round(quantos / 34)));
    for (let i = 0; i < nf; i++) { const s = nasce(.7), f = fim.clone().addScaledVector(lado, (Math.random() - .5) * .16), m = s.clone().lerp(f, .5).addScaledVector(lado, curva()).add(v4.set(0, 0, .2 + Math.random() * .8)), k = proxF * 4; proxF = (proxF + 1) % NR;
      at[0].array.set([s.x, s.y, s.z, 0], k); at[1].array.set([m.x, m.y, m.z, 0], k); at[2].array.set([f.x, f.y, f.z, 0], k); at[3].array.set([t + atraso + Math.random() * .22, dura * (1.15 + Math.random() * .4), i ? .012 + Math.random() * .012 : .036, Math.random()], k); }
    at.forEach(a => { a.needsUpdate = true; });
    for (let i = 0; i < quantos * .7; i++) { const s = nasce(.9), f = fim.clone().add(v4.set((Math.random() - .5) * .3, (Math.random() - .5) * .3, 0)); graos[prox] = { s, m: s.clone().lerp(f, .5).addScaledVector(lado, curva() + (Math.random() - .5) * .3).add(v4.set(0, 0, Math.random() * .8)), f, t: -atraso - Math.random() * .5, d: dura * (.95 + Math.random() * .5) }; prox = (prox + 1) % NF; }
    escotilha(dir, Math.min(1, .5 + quantos / 160), atraso, dura); energia = Math.min(1, energia + .22); acorda();
  }
  function passaFluxos(dt) { for (let i = 0; i < NF; i++) { const g = graos[i]; if (!g) { fA[i] = 0; continue; } g.t += dt; const k = g.t / g.d; if (k >= 1) { graos[i] = null; fA[i] = 0; continue; } if (k < 0) { fA[i] = 0; continue; }
      const e = k * k * (3 - 2 * k), q = 1 - e; fPos[i * 3] = q * q * g.s.x + 2 * q * e * g.m.x + e * e * g.f.x; fPos[i * 3 + 1] = q * q * g.s.y + 2 * q * e * g.m.y + e * e * g.f.y; fPos[i * 3 + 2] = q * q * g.s.z + 2 * q * e * g.m.z + e * e * g.f.z; fA[i] = Math.sin(Math.PI * k) * .85; }
    gf.attributes.position.needsUpdate = gf.attributes.a.needsUpdate = true;
    /* a blindagem abre do lado para onde a luz sai */
    qn.copy(nucleo.quaternion).invert(); abre.forEach((a, i) => { a.t += dt; const quer = a.f && a.t > -.18 && a.t < (a.dur || 1) * .75 ? a.f : 0; a.a = amortece(a.a, quer, quer ? 9 : 2.6, dt); v3.copy(a.d).applyQuaternion(qn); U.abr.value[i].set(v3.x, v3.y, v3.z, a.a); }); }

  /* ================= imagem: brilho em cadeia e tons de cinema, com fundo transparente ================= */
  const alvo = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: pequeno ? 2 : 4 }), NM = pequeno ? 4 : 5, mips = Array.from({ length: NM }, () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
  const passe = (frag, un = {}, soma) => { const m = new T.ShaderMaterial({ uniforms: { im: { value: null }, px: { value: new T.Vector2() }, ...un }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "uniform sampler2D im;uniform vec2 px;varying vec2 u;" + frag, depthTest: false, depthWrite: false, blending: soma ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: soma === 2 ? T.OneMinusSrcAlphaFactor : T.OneFactor }); return Object.assign(new FullScreenQuad(m), { m }); };
  const desce = passe(`uniform float lim;vec3 s(vec2 d){vec3 c=min(texture2D(im,u+d*px).rgb,vec3(14.));if(lim>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(lim*.7,lim*1.5,m);c/=1.+m*.25;}return c;}void main(){gl_FragColor=vec4(s(vec2(0.))*.2+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.2,1.);}`, { lim: { value: 0 } });
  const sobe = passe(`void main(){vec3 c=texture2D(im,u).rgb*4.;c+=(texture2D(im,u+vec2(px.x,0.)).rgb+texture2D(im,u-vec2(px.x,0.)).rgb+texture2D(im,u+vec2(0.,px.y)).rgb+texture2D(im,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(im,u+px).rgb+texture2D(im,u-px).rgb+texture2D(im,u+vec2(px.x,-px.y)).rgb+texture2D(im,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.82,1.);}`, {}, true);
  const fim = passe(`uniform sampler2D br;uniform float brilho;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec4 c=texture2D(im,u);vec3 b=vec3(texture2D(br,u+vec2(.0011,0.)).r,texture2D(br,u).g,texture2D(br,u-vec2(.0011,0.)).b);vec3 h=aces((c.rgb+b*brilho)*.92);h=mix(h*12.92,1.055*pow(max(h,1e-5),vec3(1./2.4))-.055,step(.0031308,h));vec2 e=min(u,1.-u);float mk=smoothstep(0.,.07,min(e.x,e.y));gl_FragColor=vec4(h,c.a)*mk;}`, { br: { value: null }, brilho: U.brilho }, 2);
  const corre = (q, im, w, h, para) => { q.m.uniforms.im.value = im; q.m.uniforms.px.value.set(1 / w, 1 / h); rd.setRenderTarget(para); q.render(rd); };
  /* só a zona da esfera se desenha em alta resolução; o resto do ecrã leva apenas o pó e as fitas de luz */
  const camR = cam.clone(), fundoF = new T.Scene(); fundoF.add(po); const Z = { x: 0, y: 0, l: 1 };
  function desenha() {
    if (nq++ % ritmo === 0 || parado) chave.shadow.needsUpdate = true; rd.setRenderTarget(alvo); rd.clear(); rd.render(cena, camR);
    let im = alvo; mips.forEach((m, i) => { desce.m.uniforms.lim.value = i ? 0 : 1.15; corre(desce, im.texture, im.width, im.height, m); im = m; });
    for (let i = NM - 1; i > 0; i--) corre(sobe, mips[i].texture, mips[i].width, mips[i].height, mips[i - 1]);
    rd.setRenderTarget(null); rd.setViewport(0, 0, W, H); rd.clear(); rd.render(fundoF, cam);
    fim.m.uniforms.br.value = mips[0].texture; rd.setViewport(Z.x, H - Z.y - Z.l, Z.l, Z.l); corre(fim, alvo.texture, alvo.width, alvo.height, null);
    rd.setViewport(0, 0, W, H); rd.render(frenteF, cam);
  }
  let W = 0, H = 0, quali = 1, ritmo = 2, nq = 0; chave.shadow.autoUpdate = false; const dpr = Math.min(devicePixelRatio || 1, pequeno ? 1.75 : 1.5);
  function medir() {
    const b = tela.getBoundingClientRect(), v = vaga.getBoundingClientRect(); W = b.width; H = b.height; if (!W || !H) return;
    rd.setPixelRatio(dpr); rd.setSize(W, H, false);
    /* a esfera fica centrada na vaga da página e enche-a, mesmo com a tela a ocupar tudo */
    const cx = v.left - b.left + v.width / 2, cy = v.top - b.top + v.height / 2, raio = Math.min(v.width, v.height) / 2 * .985; Z.l = raio * 2.62; Z.x = cx - Z.l / 2; Z.y = cy - Z.l / 2;
    let w = Math.round(Math.min(pequeno ? 820 : 1180, Z.l * Math.min(2.5, (devicePixelRatio || 1) * (pequeno ? 1 : 1.6))) * quali), h = w; alvo.setSize(w, h); for (const m of mips) { w = Math.max(2, w >> 1); m.setSize(w, w); }
    const dist = 2.98 * H / 2 / (raio * Math.tan(T.MathUtils.degToRad(15))); cam.userData.d = dist;
    for (const c of [cam, camR]) { c.near = Math.max(.5, dist - 7); c.far = dist + 9; c.position.set(0, 0, dist); c.aspect = W / H; }
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); camR.setViewOffset(W, H, W / 2 - cx + Z.x, H / 2 - cy + Z.y, Z.l, Z.l); for (const c of [cam, camR]) { c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    U.px.value = dpr * raio / 300 * 1.05 * dist / 6; if (antes || parado) desenha(); acorda();
  }
  const ro = new ResizeObserver(medir); ro.observe(tela); ro.observe(vaga);

  /* ================= vida ================= */
  let rato = null, arrasto = null, puxo = { x: 0, y: 0 }, rot = { x: 0, y: 0 }, energia = 0, anim = 0, antes = 0, visivel = true, t = 0, media = 16, contaQ = 0, sujo = 0, velho = false, solto = 9;
  const olhar = new T.Vector3(0, 0, 1), alvoOlhar = new T.Vector3(), ray = new T.Raycaster(), m2 = new T.Vector2();
  function passo(dt) {
    t += dt; U.t.value = t; U.entra.value = parado ? 1 : amortece(U.entra.value, 1, 2.1, dt); U.onda.value = Math.min(9, U.onda.value + dt * .75); const E = U.entra.value;
    energia = Math.max(0, energia - dt * 1.3); U.voz.value = amortece(U.voz.value, Math.min(.8, energia), 5, dt); passaFluxos(dt);
    U.cor.value.lerp(geral === "mal" ? MAL : geral === "duvida" ? AMBAR : LUZ, 1 - Math.exp(-3 * dt)); luzNucleo.color.copy(U.cor.value); luzNucleo.intensity = (2 + U.voz.value * 14) * E;
    for (const m of [aroLuz.material, fitaLuz.material]) m.color.copy(U.cor.value).multiplyScalar((1.15 + U.voz.value * 1.6) * E); luzinha.color.copy(U.cor.value).multiplyScalar(1.7);
    /* ao largar, volta devagar à posição em que se vê tudo */
    solto += dt; if (!arrasto && solto > 2.2) { puxo.x = amortece(puxo.x, 0, 1.1, dt); puxo.y = amortece(puxo.y, 0, 1.1, dt); } rot.x = amortece(rot.x, puxo.x, 7, dt); rot.y = amortece(rot.y, puxo.y, 7, dt); const bal = parado ? 0 : 1;
    dentro.rotation.set(rot.x + bal * .07 * Math.sin(t * .27), rot.y + bal * .08 * Math.sin(t * .21 + 1), 0); armacao.rotation.set(.62 + rot.x * .6 + bal * .035 * Math.sin(t * .19), rot.y * .6 + bal * .09 * Math.sin(t * .16), -.38); orbita.rotation.y += dt * (parado ? 0 : .06); disco.rotation.z += dt * (parado ? 0 : .012); meridiano.rotation.x = -armacao.rotation.x * .8;
    aroGira.rotation.z -= dt * (parado ? 0 : .22 + U.voz.value * 2.2);
    /* para onde se vira: o serviço escolhido, depois o rato, senão passeia */
    const al = escolhido && (aneis.find(a => a.id === escolhido)?.conta || placas.find(p => p.id === escolhido)?.g);
    if (al) { al.getWorldPosition(alvoOlhar); alvoOlhar.z += 6.2; } else if (rato) alvoOlhar.set(rato.x * .95, rato.y * .8, 3.6); else alvoOlhar.set(Math.sin(t * .31) * .7 + Math.sin(t * .83) * .2, Math.sin(t * .23) * .4, 3.4);
    olhar.lerp(alvoOlhar.normalize(), 1 - Math.exp(-3.6 * dt)).normalize(); nucleo.quaternion.setFromUnitVectors(ez, olhar); corpo.rotation.z = 0;
    simbolo.rotation.set(.05, .1 * Math.sin(t * .5) * bal, 0); simbolo.scale.setScalar(AWL / largo * E * (1 + U.voz.value * .04)); frente.emissiveIntensity = .17 + U.voz.value * .4; frente.emissive.copy(geral === "mal" ? MAL : BR); lado.emissive.set(geral === "mal" ? "#c01f2c" : "#2547f5"); lado.color.set(geral === "mal" ? "#e04450" : "#3a62ff");
    for (const a of aneis) { if (!parado) a.giro.rotation.z += a.vel * dt; const q = !escolhido || escolhido === a.id ? 1 : .13; let mexe = Math.abs(q - a.alfa) > .004 || E < .995 || sujo > 0; a.alfa = amortece(a.alfa, q, 7, dt);
      for (let i = 0; i < N; i++) if (Math.abs(a.alvo[i] - a.v[i]) > .001) { a.v[i] = amortece(a.v[i], a.alvo[i], 5, dt); mexe = true; }
      if (mexe) pintaAnel(a, E, velho); a.g.scale.setScalar(.6 + .4 * E);
      a.fino.material.color.copy(velho ? CINZA : a.ok ? LUZ : MAL).multiplyScalar((!a.ok ? 1.2 + .8 * Math.sin(t * 3.2) : escolhido === a.id ? 1.8 : .32) * (.1 + .9 * a.alfa)); a.led.material.color.copy(velho ? CINZA : a.ok ? BR : MAL).multiplyScalar(.25 + 1.6 * a.alfa); }
    sujo = Math.max(0, sujo - 1);
    for (const p of placas) { p.g.getWorldPosition(v3); p.g.up.set(0, 1, 0); p.g.lookAt(v3.x * .75, v3.y * .75, v3.z + 6); p.esc = amortece(p.esc, escolhido === p.id ? 1.4 : 1, 8, dt); p.g.scale.setScalar(p.esc * Math.max(.001, E)); const k = !escolhido || escolhido === p.id ? 1 : .2; p.sinal.material.color.copy(p.ok ? LUZ : MAL).multiplyScalar(k * 1.7); p.vid.material.emissive.copy(p.ok ? LUZ : MAL); p.vid.material.emissiveIntensity = (p.ok ? .1 : .6) * k; }
    armacao.scale.setScalar(.75 + .25 * E); po.rotation.y = rot.y * .25 + t * .006; nucleo.scale.setScalar(CORPO * (1 + bal * .006 * Math.sin(t * 1.1)));
  }
  function quadro(agora) {
    anim = 0; if (!W) return; const real = antes ? agora - antes : 16, dt = Math.min(.05, real / 1000); antes = agora; passo(dt); desenha();
    /* aparelho fraco: baixa a resolução e depois as sombras, em vez de engasgar */
    if (!parado && real < 400 && t > 4) { media += (real - media) * .05; if (++contaQ > 60 && media > 24) { contaQ = 0; media = 17; if (quali > .62) { quali *= .84; medir(); } else ritmo = 8; } }
    if (!parado) acorda();
  }
  function acorda() { if (!anim && visivel && !document.hidden) anim = requestAnimationFrame(quadro); }
  /* sem animações: resolve tudo de uma vez e desenha uma imagem parada */
  function parada() { if (parado) { for (let i = 0; i < 40; i++) passo(.05); acorda(); } }
  new IntersectionObserver(l => { visivel = l[0].isIntersecting; antes = 0; acorda(); }).observe(tela);
  document.addEventListener("visibilitychange", () => { antes = 0; acorda(); });
  const aponta = e => { const b = tela.getBoundingClientRect(), v = vaga.getBoundingClientRect(); m2.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); return { x: (e.clientX - v.left - v.width / 2) / (v.width / 2), y: -(e.clientY - v.top - v.height / 2) / (v.height / 2) }; };
  if (!parado && matchMedia("(hover:hover)").matches) { addEventListener("pointermove", e => { rato = aponta(e); rato.x = Math.max(-1.6, Math.min(1.6, rato.x)); rato.y = Math.max(-1.4, Math.min(1.4, rato.y)); }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { rato = null; }); }
  vaga.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, rx: puxo.x, ry: puxo.y, m: 0 }; try { vaga.setPointerCapture(e.pointerId); } catch (_) {} });
  vaga.addEventListener("pointermove", e => { if (!arrasto) return; const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y; arrasto.m = Math.max(arrasto.m, Math.hypot(dx, dy)); puxo.y = arrasto.ry + dx * .006; if (e.pointerType !== "touch") puxo.x = Math.max(-.9, Math.min(.9, arrasto.rx + dy * .005)); parada(); });
  vaga.addEventListener("pointerup", e => { const a = arrasto; arrasto = null; solto = 0; if (!a || a.m > 7) return; aponta(e); ray.setFromCamera(m2, cam); const h = ray.intersectObjects(alvos, false)[0]; aoTocar(h ? h.object.userData.id : null); });
  vaga.addEventListener("pointercancel", () => { arrasto = null; solto = 0; });
  medir();
  return {
    dados(D, estado) {
      geral = estado; velho = estado === "duvida"; if (!D) return parada();
      const S = D.itens.filter(i => i.tipo === "site"), A = D.itens.filter(i => i.tipo === "app"), k = [...S, ...A].map(i => i.id).join("|");
      if (k !== this.k) { limpa(); this.k = k; aneis = S.map((s, i) => fazAnel(s.id, i, S.length)); placas = A.map((s, i) => fazPlaca(s.id, i, A.length)); }
      S.forEach((s, j) => { const a = aneis[j], h = (s.hist || []).slice(-N), ini = N - h.length, max = Math.max(400, ...h); a.ok = s.ok; for (let i = 0; i < N; i++) { const x = i < ini ? null : h[i - ini]; a.est[i] = x === null ? 0 : x < 0 ? 2 : 1; a.alvo[i] = x === null ? 0 : x < 0 ? .12 : .02 + .075 * Math.sqrt(x / max); } });
      A.forEach((s, j) => { const p = placas[j]; p.ok = s.ok && s.assinada; p.sinal.geometry = p.ok ? gCerto : gErrado; });
      if (this.v !== D.agora) { this.v = D.agora; U.onda.value = parado ? 9 : -.2; } sujo = 3; parada(); acorda();
    },
    escolher(id) { escolhido = id; sujo = 3; parada(); acorda(); },
    lanca, _teste(s) { visivel = false; for (let i = 0; i < Math.round(s * 30); i++) passo(1 / 30); desenha(); }, _pinta() { desenha(); }
  };
}
