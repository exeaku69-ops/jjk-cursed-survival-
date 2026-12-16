const CHARACTERS={
 yuji:{name:'Yuji Itadori',color:0xff6b6b,ability:'Divergent Fist',dmg:80,ce:20,cooldown:550,desc:'Balanced fighter'},
 megumi:{name:'Megumi Fushiguro',color:0x4a90e2,ability:'Ten Shadows',dmg:100,ce:25,cooldown:800,desc:'Shikigami technique'},
 nobara:{name:'Nobara Kugisaki',color:0xffb347,ability:'Straw Doll',dmg:120,ce:30,cooldown:700,desc:'Resonance attack'},
 gojo:{name:'Satoru Gojo',color:0x00ffff,ability:'Hollow Purple',dmg:250,ce:45,cooldown:1500,desc:'Limitless technique'},
 todo:{name:'Aoi Todo',color:0x9b59b6,ability:'Boogie Woogie',dmg:130,ce:28,cooldown:900,desc:'Black Flash'},
 yuta:{name:'Yuta Okkotsu',color:0xffffff,ability:'Copy + Rika',dmg:200,ce:40,cooldown:1200,desc:'Special grade'}
};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080817);scene.fog=new THREE.Fog(0x080817,35,145);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x8b9cff,0x171020,1.4));
const sun=new THREE.DirectionalLight(0xb7caff,1.5);sun.position.set(25,45,20);sun.castShadow=true;scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x171729,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(200,50,0x49345f,0x29243d);grid.position.y=.02;scene.add(grid);
for(let i=0;i<55;i++){const w=3+Math.random()*6,h=4+Math.random()*17;const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshStandardMaterial({color:0x292941}));m.position.set((Math.random()-.5)*160,h/2,(Math.random()-.5)*160);m.castShadow=true;scene.add(m);}
const particlePos=[];for(let i=0;i<500;i++)particlePos.push((Math.random()-.5)*180,Math.random()*25,(Math.random()-.5)*180);
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(particlePos,3));const particles=new THREE.Points(pg,new THREE.PointsMaterial({color:0xb000ff,size:.32,transparent:true,opacity:.65}));scene.add(particles);
function makeFighter(color,boss=false){const g=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.16});const body=new THREE.Mesh(new THREE.CapsuleGeometry(boss?.7:.38,boss?2.1:.8,4,8),mat);body.position.y=boss?2.1:1;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(boss?.65:.32,16,12),new THREE.MeshStandardMaterial({color:0xffd1b0}));head.position.y=boss?3.8:1.9;g.add(head);const aura=new THREE.Mesh(new THREE.SphereGeometry(boss?2.6:.8,16,12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13}));aura.position.y=boss?2:1;g.add(aura);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;}
let socket,myId,selectedChar,localPlayer,bossMesh,bossState,gameEnded=false,lastAttack=0,lastSent=0;
const remotePlayers={},myState={x:0,y:1,z:10,hp:100,ce:100,alive:true};const keys={};
const list=document.getElementById('charList');
Object.entries(CHARACTERS).forEach(([key,c])=>{const el=document.createElement('div');el.className='charCard';el.innerHTML=`<h3>${c.name}</h3><p>${c.desc}</p><p class="ability">${c.ability}</p>`;el.addEventListener('click',()=>selectCharacter(key));list.appendChild(el);});
function selectCharacter(key){selectedChar=key;document.getElementById('charSelect').style.display='none';document.getElementById('charInfo').textContent=CHARACTERS[key].name;connect();}
function connect(){
 socket=io({transports:['websocket','polling']});
 socket.on('connect',()=>document.getElementById('status').textContent='Online • waiting for partner');
 socket.on('connect_error',()=>document.getElementById('status').textContent='Connection failed — check server');
 socket.on('full',()=>{document.getElementById('status').textContent='Room full (2/2 players)';});
 socket.on('init',d=>{myId=d.id;Object.values(d.players).forEach(p=>{if(p.id!==myId)spawnRemote(p)});localPlayer=makeFighter(CHARACTERS[selectedChar].color);localPlayer.position.set(0,0,10);scene.add(localPlayer);bossState=d.boss;createBoss(d.boss);socket.emit('selectCharacter',selectedChar);document.getElementById('status').textContent='Online • '+Object.keys(d.players).length+'/2 players';});
 socket.on('playerJoined',p=>{spawnRemote(p);document.getElementById('status').textContent='Partner connected';});
 socket.on('playerUpdated',p=>{if(remotePlayers[p.id]){scene.remove(remotePlayers[p.id]);remotePlayers[p.id]=makeFighter(CHARACTERS[p.character]?.color||0x888888);remotePlayers[p.id].position.set(p.x,0,p.z);scene.add(remotePlayers[p.id]);}});
 socket.on('playerMoved',p=>{if(remotePlayers[p.id]){remotePlayers[p.id].position.set(p.x,0,p.z);remotePlayers[p.id].rotation.y=p.rot||0;}});
 socket.on('playerLeft',id=>{if(remotePlayers[id]){scene.remove(remotePlayers[id]);delete remotePlayers[id];}document.getElementById('status').textContent='Partner disconnected';});
 socket.on('bossUpdate',b=>{bossState=b;document.getElementById('bossHpFill').style.width=(b.hp/b.maxHp*100)+'%';});
 socket.on('bossDefeated',()=>endGame(true));
 socket.on('playerDamaged',d=>{myState.hp=d.hp;myState.alive=d.alive;document.getElementById('hpFill').style.width=d.hp+'%';if(!d.alive)endGame(false);});
}
function spawnRemote(p){if(remotePlayers[p.id])scene.remove(remotePlayers[p.id]);const m=makeFighter(CHARACTERS[p.character]?.color||0x888888);m.position.set(p.x,0,p.z);scene.add(m);remotePlayers[p.id]=m;}
function createBoss(b){if(bossMesh)scene.remove(bossMesh);bossMesh=makeFighter(0xa00016,true);bossMesh.position.set(b.x,0,b.z);scene.add(bossMesh);document.getElementById('bossName').textContent=b.name;document.getElementById('bossHpFill').style.width=(b.hp/b.maxHp*100)+'%';}
function attack(){if(!localPlayer||!myState.alive||gameEnded||!socket?.connected)return;const c=CHARACTERS[selectedChar],now=Date.now();if(now-lastAttack<c.cooldown||myState.ce<c.ce)return;lastAttack=now;myState.ce-=c.ce;document.getElementById('ceFill').style.width=myState.ce+'%';const fx=new THREE.Mesh(new THREE.SphereGeometry(.7,12,10),new THREE.MeshBasicMaterial({color:c.color,transparent:true,opacity:.8}));fx.position.copy(localPlayer.position);fx.position.y=1.5;scene.add(fx);let t=0;const anim=()=>{t+=.12;fx.scale.setScalar(1+t*3);fx.material.opacity=Math.max(0,.8-t);if(t<1)requestAnimationFrame(anim);else scene.remove(fx);};anim();if(bossMesh&&bossState?.alive&&localPlayer.position.distanceTo(bossMesh.position)<10)socket.emit('attackBoss',c.dmg);setTimeout(()=>{myState.ce=Math.min(100,myState.ce+25);document.getElementById('ceFill').style.width=myState.ce+'%';},900);}
function jump(){if(localPlayer&&localPlayer.position.y<=1.02)localPlayer.userData.vy=7;}
function endGame(win){if(gameEnded)return;gameEnded=true;document.getElementById('gameOver').style.display='flex';document.getElementById('endTitle').textContent=win?'VICTORY!':'YOU DIED';document.getElementById('endMsg').textContent=win?'You defeated Sukuna!':'The curses won this battle.';}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')jump();if(e.code==='Enter')attack();});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('mousedown',e=>{if(e.button===0)attack();});
document.getElementById('attackBtn').addEventListener('pointerdown',e=>{e.preventDefault();attack();});
document.getElementById('jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
let joy={x:0,y:0};const joyEl=document.getElementById('joystick'),stick=document.getElementById('stick');let joyPointer=null;
joyEl.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joyEl.setPointerCapture(joyPointer);moveJoy(e);});
joyEl.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoy(e);});
function moveJoy(e){const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=37;if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function resetJoy(){joyPointer=null;joy.x=joy.y=0;stick.style.transform='translate(0,0)';}
joyEl.addEventListener('pointerup',resetJoy);joyEl.addEventListener('pointercancel',resetJoy);
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(localPlayer&&!gameEnded&&myState.alive){let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+joy.y;const len=Math.hypot(x,z);if(len>.08){x/=Math.max(1,len);z/=Math.max(1,len);const speed=8*dt;localPlayer.position.x=Math.max(-92,Math.min(92,localPlayer.position.x+x*speed));localPlayer.position.z=Math.max(-92,Math.min(92,localPlayer.position.z+z*speed));localPlayer.rotation.y=Math.atan2(x,z);if(Date.now()-lastSent>65&&socket?.connected){lastSent=Date.now();socket.emit('move',{x:localPlayer.position.x,y:localPlayer.position.y,z:localPlayer.position.z,rot:localPlayer.rotation.y});}}
 if(localPlayer.userData.vy){localPlayer.position.y+=localPlayer.userData.vy*dt;localPlayer.userData.vy-=18*dt;if(localPlayer.position.y<0){localPlayer.position.y=0;localPlayer.userData.vy=0;}}
 const off=new THREE.Vector3(0,5,8).applyAxisAngle(new THREE.Vector3(0,1,0),localPlayer.rotation.y);camera.position.lerp(localPlayer.position.clone().add(off),.12);camera.lookAt(localPlayer.position.x,localPlayer.position.y+1.5,localPlayer.position.z);
 if(bossMesh&&bossState?.alive){const dx=localPlayer.position.x-bossMesh.position.x,dz=localPlayer.position.z-bossMesh.position.z,dist=Math.hypot(dx,dz);if(dist>2){bossMesh.position.x+=dx/dist*1.5*dt;bossMesh.position.z+=dz/dist*1.5*dt;}bossMesh.rotation.y=Math.atan2(dx,dz);if(dist<5&&Math.random()<dt*.5&&socket?.connected)socket.emit('bossAttack',{x:bossMesh.position.x,z:bossMesh.position.z,dmg:15});}
 }else if(!localPlayer){camera.position.set(0,12,25);camera.lookAt(0,0,0);}
 particles.rotation.y+=dt*.04;renderer.render(scene,camera);}
animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
