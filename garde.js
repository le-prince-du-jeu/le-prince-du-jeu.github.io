/* Le service de garde : ce qui a une empreinte dans son adresse (?v=…, posée par prepare.py) ne change jamais ; il est gardé une fois pour toutes, et relu sans rien demander au réseau. GitHub Pages, lui, fait revérifier chaque fichier au bout de dix minutes.
   Une mise à jour arrive toujours : la page elle-même (index.html) est toujours redemandée au réseau (une simple vérification si elle n'a pas changé), et c'est elle qui donne les adresses. Seul ce qui a changé se télécharge alors.
   Sans réseau, ou s'il met plus d'une seconde et demie à répondre, on entre tout de suite avec la dernière version gardée, entière ; la nouvelle sera là la fois suivante. Une page n'est gardée comme telle qu'une fois son jeu ouvert et gardé lui aussi (message « v ») : jamais une page neuve avec un jeu qui manque.
   Un fichier n'est gardé que si son contenu a bien l'empreinte de son adresse : juste après une mise en ligne, un relais peut encore servir l'ancien.
   Pour tout arrêter : remplacer ce fichier par « self.registration.unregister() » et vider les caches ; la page n'en a pas besoin pour marcher. */
const C='prince-garde-1',racine=new URL('./',self.location).href,NEUVE=racine+'?neuve';// NEUVE : la page du réseau, tant que son jeu ne s'est pas ouvert
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('prince-garde-')&&k!==C)await caches.delete(k);await self.clients.claim();})()));
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,5).map(x=>x.toString(16).padStart(2,'0')).join('');
async function range(u,r){try{const b=await r.arrayBuffer();if(await hex(b)!==new URL(u).searchParams.get('v'))return;const h=new Headers();for(const k of['content-type'])if(r.headers.get(k))h.set(k,r.headers.get(k));h.set('content-length',b.byteLength);await(await caches.open(C)).put(u,new Response(b,{headers:h}));}catch(e){/* plus de place, navigation privée : tant pis, le réseau suffit */}}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!q.url.startsWith(racine)||q.headers.has('range'))return;
 if(q.mode==='navigate'){if(u.href.split(/[?#]/)[0]!==racine&&u.href.split(/[?#]/)[0]!==racine+'index.html')return;
  e.respondWith((async()=>{const k=await caches.open(C).catch(()=>null),d=k&&await k.match(racine).catch(()=>null),
   net=fetch(q.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok&&!r.redirected&&k){const c=r.clone();e.waitUntil(k.put(NEUVE,c).catch(()=>{}));}return r;});
   if(!d)return net;const r=await Promise.race([net.catch(()=>null),new Promise(o=>setTimeout(o,1500,null))]);if(r&&r.ok)return r;e.waitUntil(net.catch(()=>{}));return d;})());return;}
 if(!u.searchParams.get('v'))return;
 e.respondWith((async()=>{const k=await caches.open(C).catch(()=>null),d=k&&await k.match(u.href).catch(()=>null);if(d)return d;const r=await fetch(q);if(r.ok&&r.status===200)e.waitUntil(range(u.href,r.clone()));return r;})());});
// la page dit ce qui est encore de cette version (le reste s'efface) et ce qu'elle a déjà reçu avant nous (relu dans le cache du navigateur, sans réseau)
self.addEventListener('message',e=>{const m=e.data||{};e.waitUntil((async()=>{try{const k=await caches.open(C),L=await k.keys();if(m.v){let n=await k.match(NEUVE);if(!n&&!await k.match(racine))n=await fetch(racine,{cache:'force-cache'}).catch(()=>null);/* tout premier passage : ce service n'était pas encore là quand la page est arrivée */if(n&&(await n.clone().text()).includes("'"+m.v+"'")){await k.put(racine,n);await k.delete(NEUVE);}}
 if(m.valides){const V=new Set(m.valides.map(u=>new URL(u,racine).href));V.add(racine);V.add(NEUVE);for(const q of L)if(!V.has(q.url))await k.delete(q);}
 const la=new Set(L.map(q=>q.url));for(const x of m.recus||[]){const u=new URL(x,racine).href;if(la.has(u)||!new URL(u).searchParams.get('v'))continue;const r=await fetch(u,{cache:'force-cache'}).catch(()=>null);if(r&&r.ok)await range(u,r);}}catch(x){}})());});
