/* Le service de garde : ce qui a une empreinte dans son adresse (?v=…, posée par prepare.py) ne change jamais ; il est gardé une fois pour toutes, et relu sans rien demander au réseau. GitHub Pages, lui, fait revérifier chaque fichier au bout de dix minutes.
   Une mise à jour arrive toujours : la page elle-même (index.html) vient toujours du réseau, et c'est elle qui donne les adresses. Sa dernière copie ne sert que sans réseau.
   Un fichier n'est gardé que si son contenu a bien l'empreinte de son adresse : juste après une mise en ligne, un relais peut encore servir l'ancien.
   Pour tout arrêter : remplacer ce fichier par « self.registration.unregister() » et vider les caches ; la page n'en a pas besoin pour marcher. */
const C='prince-garde-1',racine=new URL('./',self.location).href;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('prince-garde-')&&k!==C)await caches.delete(k);await self.clients.claim();})()));
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,5).map(x=>x.toString(16).padStart(2,'0')).join('');
async function range(u,r){try{const b=await r.arrayBuffer();if(await hex(b)!==new URL(u).searchParams.get('v'))return;const h=new Headers();for(const k of['content-type'])if(r.headers.get(k))h.set(k,r.headers.get(k));h.set('content-length',b.byteLength);await(await caches.open(C)).put(u,new Response(b,{headers:h}));}catch(e){/* plus de place, navigation privée : tant pis, le réseau suffit */}}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!q.url.startsWith(racine)||q.headers.has('range'))return;
 if(q.mode==='navigate'){if(u.href.split(/[?#]/)[0]!==racine&&u.href.split(/[?#]/)[0]!==racine+'index.html')return;
  e.respondWith((async()=>{try{const r=await fetch(q);if(r.ok&&!r.redirected){const c=r.clone();e.waitUntil(caches.open(C).then(k=>k.put(racine,c)).catch(()=>{}));}return r;}catch(x){const r=await caches.match(racine);if(r)return r;throw x;}})());return;}
 if(!u.searchParams.get('v'))return;
 e.respondWith((async()=>{const k=await caches.open(C).catch(()=>null),d=k&&await k.match(u.href).catch(()=>null);if(d)return d;const r=await fetch(q);if(r.ok&&r.status===200)e.waitUntil(range(u.href,r.clone()));return r;})());});
// la page dit ce qui est encore de cette version (le reste s'efface) et ce qu'elle a déjà reçu avant nous (relu dans le cache du navigateur, sans réseau)
self.addEventListener('message',e=>{const m=e.data||{};e.waitUntil((async()=>{try{const k=await caches.open(C),L=await k.keys();if(m.valides){const V=new Set(m.valides.map(u=>new URL(u,racine).href));V.add(racine);for(const q of L)if(!V.has(q.url))await k.delete(q);}
 const la=new Set(L.map(q=>q.url));for(const x of m.recus||[]){const u=new URL(x,racine).href;if(la.has(u)||!new URL(u).searchParams.get('v'))continue;const r=await fetch(u,{cache:'force-cache'}).catch(()=>null);if(r&&r.ok)await range(u,r);}}catch(x){}})());});
