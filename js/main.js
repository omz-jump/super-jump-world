/* SUPER JUMP WORLD - web platformer (Phaser 3). Original assets only. */
(function(){
"use strict";

// ---- YouTube Playables SDK hook (no-op outside YouTube) ----
var yt = (typeof ytgame !== "undefined") ? ytgame : null;
var IN_YT = !!(yt && yt.IN_PLAYABLES_ENV);
var ytLoadP = null, ytLoadOk = false;
function ytFirstFrame(){ try{ if(yt) yt.game.firstFrameReady(); }catch(e){} }
function ytReady(){ try{ if(yt) yt.game.gameReady(); }catch(e){} }
function ytScore(s){ try{ if(IN_YT) yt.engagement.sendScore({value: Math.round(s)}); }catch(e){} }
function ytSave(){ if(!IN_YT || !ytLoadP) return; ytLoadP.then(function(){ if(!ytLoadOk) return; try{ yt.game.saveData(JSON.stringify({v:1, best:window.__best||0, world:window.__world||0})); }catch(e){} }); }
function ytLoad(){ if(!IN_YT) return; try{ ytLoadP = yt.game.loadData().then(function(d){ ytLoadOk=true; try{ var o=JSON.parse(d); if(o && o.best) window.__best=o.best; if(o && o.world) window.__world=o.world; }catch(e){} }).catch(function(){ ytLoadOk=false; }); }catch(e){} }
function ytPaused(){ var sc=window.__game && window.__game.scene.scenes[0], s=window.__state; if(!sc) return;
  if(s && s.started && !s.over){ if(!s.paused) togglePause(sc); }
  else { try{ sc.tweens.pauseAll(); sc.sound.pauseAll(); }catch(e){} window.__ytBg=true; }
  ytSave(); }
function ytResumed(){ var sc=window.__game && window.__game.scene.scenes[0], s=window.__state; if(!sc) return;
  if(s && s.paused){ togglePause(sc); }
  else if(window.__ytBg){ try{ sc.tweens.resumeAll(); sc.sound.resumeAll(); }catch(e){} window.__ytBg=false; } }
if(IN_YT){
  try{ yt.system.onPause(ytPaused); }catch(e){}
  try{ yt.system.onResume(ytResumed); }catch(e){}
  try{ yt.system.onAudioEnabledChange(function(on){ try{ window.__game.sound.mute = !on; }catch(e){} }); }catch(e){}
  ytLoad();
}

var TILE = 32, LW = 210, LH = 15;
var GRAV = 2100, MAXWALK = 240, MAXRUN = 390, ACCEL = 2400, DECEL = 3000;
var JUMPV = -820, COYOTE = 110, BUFFER = 140;
var GRID_W = LW*TILE, GRID_H = LH*TILE;

// ---------------- level construction ----------------
var LEVELS = [
  {name:'PLAINE', sky:'#5c94fc', tint:null, etint:null, decor:'day'},
  {name:'NUIT', sky:'#151538', tint:0x99aaff, etint:0xbbbbff, decor:'night'},
  {name:'GROTTE', sky:'#14141c', tint:0xcc9999, etint:0xffccaa, decor:'cave'},
  {name:'CIEL', sky:'#87ceeb', tint:null, etint:null, decor:'sky'}
];
function buildLevel(levelIdx){
  var g = [], r, c, i, k;
  for(r=0;r<LH;r++){ g.push(new Array(LW).fill(null)); }
  var items = [];
  function put(t,rr,cc){ if(rr>=0&&rr<LH&&cc>=0&&cc<LW){ g[rr][cc]=t; items.push({t:t,r:rr,c:cc}); } }
  function ground(c0,c1){ for(c=c0;c<=c1;c++){ put('ground',12,c); put('dirt',13,c); put('dirt',14,c); } }
  function pipe(cc,h){ var top=12-h; put('pipeTL',top,cc); put('pipeTR',top,cc+1);
    for(r=top+1;r<12;r++){ put('pipeL',r,cc); put('pipeR',r,cc+1); } }
  function stairsUp(cc,h){ for(i=0;i<h;i++) for(k=0;k<=i;k++) put('hard',11-k,cc+i); }
  function stairsDown(cc,h){ for(i=0;i<h;i++) for(k=0;k<h-i;k++) put('hard',11-k,cc+i); }
  function coinRow(rr,c0,n){ for(i=0;i<n;i++) put('coin',rr,c0+i); }
  function coinArc(cc,rr,n){ for(i=0;i<n;i++){ var dy=Math.round(Math.sin(i/(n-1)*Math.PI)*-2); put('coin',rr+dy,cc+i); } }
  function plat(rr,c0,n,t){ for(i=0;i<n;i++) put(t||'brick',rr,c0+i); }
  function cloud(cc,rr){ items.push({t:'cloud',r:rr,c:cc}); }
  function hill(cc){ items.push({t:'hill',r:11,c:cc}); }
  function bush(cc){ items.push({t:'bush',r:11,c:cc}); }

  if(levelIdx===0){ // ---- MONDE 1 : PLAINE ----
  ground(0,27); ground(31,61); ground(65,94); ground(100,149); ground(153,209);

  items.push({t:'spawn',r:11,c:2});
  cloud(6,2); cloud(20,3); cloud(38,1); cloud(55,3); cloud(75,2); cloud(95,4); cloud(115,1); cloud(140,3); cloud(165,2); cloud(190,3);
  hill(5); bush(18); hill(45); bush(70); hill(105); bush(120); hill(160); bush(180);

  put('q',8,16);
  put('brick',8,20); put('q',8,21); put('brick',8,22); put('qstar',8,23); put('brick',8,24);
  coinArc(28,9,3);
  put('grumpo',11,26);
  pipe(34,2); pipe(40,3); pipe(46,4);
  put('grumpo',11,37); put('grumpo',11,43); put('bee',6,44); put('grumpo',11,49);
  plat(8,52,5,'brick'); put('q',8,54); coinRow(6,52,5);
  stairsUp(58,4);
  put('coin',8,62); put('coin',8,63); put('coin',8,64);
  put('q1up',5,60);
  items.push({t:'checkpoint',r:11,c:68});
  put('snail',11,75); put('grumpo',11,80); put('grumpo',11,82);
  pipe(86,3); put('qstar',8,90);
  plat(9,95,1); plat(9,97,1); plat(9,99,1);
  coinRow(7,95,5); put('bee',6,97);
  put('grumpo',11,105); put('grumpo',11,107); put('snail',11,112);
  plat(8,110,4,'brick'); coinRow(6,110,4);
  pipe(125,4); put('bee',5,123); put('grumpo',11,120); put('grumpo',11,130);
  put('brick',8,133); put('q',8,134); put('q',8,135); put('brick',8,136); coinRow(6,133,4);
  put('snail',11,145);
  stairsUp(158,6);
  items.push({t:'flag',r:11,c:166});
  coinArc(170,8,3);
  put('grumpo',11,180); put('grumpo',11,185); pipe(190,2); put('q',8,195);
  }

  if(levelIdx===1){ // ---- MONDE 2 : NUIT ----
    ground(0,20); ground(25,48); ground(54,80); ground(86,110); ground(115,140); ground(145,209);
    items.push({t:'spawn',r:11,c:2});
    hill(5); bush(12); hill(60); bush(95); hill(130); bush(170);
    put('q',8,10); put('grumpo',11,15);
    pipe(28,2); pipe(34,3); put('grumpo',11,31); coinArc(31,7,3);
    put('bee',6,44); plat(8,42,4,'brick'); coinRow(6,42,4);
    put('q',8,50); put('brick',8,56); put('qstar',8,57); put('brick',8,58);
    stairsUp(62,3); put('grumpo',11,66); put('grumpo',11,68);
    items.push({t:'checkpoint',r:11,c:72});
    pipe(78,4); put('snail',11,84); put('bee',5,88);
    plat(9,92,2); plat(8,96,2); plat(7,100,2); coinRow(5,92,6);
    put('grumpo',11,105); put('snail',11,108);
    pipe(118,3); pipe(124,4); put('bee',6,121); put('q1up',5,125);
    put('q',8,130); put('q',8,131); coinRow(6,128,5);
    coinRow(4,117,4); // cachette au-dessus des tuyaux jumeaux
    stairsUp(150,5);
    items.push({t:'flag',r:11,c:162});
    put('grumpo',11,170); put('grumpo',11,175); pipe(182,3); put('q',8,190); coinArc(186,8,3);
  }

  if(levelIdx===2){ // ---- MONDE 3 : GROTTE ----
    ground(0,24); ground(28,52); ground(56,84); ground(88,120); ground(124,150); ground(154,209);
    items.push({t:'spawn',r:11,c:2});
    put('q',8,8); put('snail',11,12); put('snail',11,16);
    plat(8,20,3,'brick'); coinRow(6,20,3);
    put('grumpo',11,30); plat(9,33,2); plat(7,37,2); plat(9,41,2); put('q',8,37);
    put('snail',11,48); put('snail',11,50);
    pipe(58,2); put('q1up',6,59); put('qstar',8,62); put('brick',8,61); put('brick',8,63);
    items.push({t:'checkpoint',r:11,c:66});
    put('bee',6,70); put('snail',11,74); put('snail',11,78);
    plat(8,82,5,'brick'); coinRow(6,82,5);
    stairsUp(90,3); stairsDown(94,3);
    put('grumpo',11,100); put('snail',11,104); put('bee',6,107);
    plat(9,110,2); plat(7,114,2); plat(9,118,2);
    coinRow(4,125,4); // cachette au-dessus du grand tuyau
    pipe(126,4); put('snail',11,132); put('snail',11,136); put('q',8,134);
    stairsUp(156,4);
    items.push({t:'flag',r:11,c:166});
    put('snail',11,175); put('grumpo',11,180); pipe(186,2); coinArc(190,8,4);
  }

  if(levelIdx===3){ // ---- MONDE 4 : CIEL ----
    ground(0,6);
    items.push({t:'spawn',r:11,c:2});
    put('cloudplat',10,10); put('cloudplat',10,11);
    put('cloudplat',9,15); put('cloudplat',9,16); put('cloudplat',9,17); put('coin',7,16);
    put('cloudplat',8,20); put('cloudplat',8,21); put('cloudplat',8,22); put('q1up',5,21);
    put('q',6,26); put('cloudplat',10,26); put('cloudplat',10,27);
    put('bee',6,31); put('cloudplat',9,31); put('cloudplat',9,32); put('cloudplat',9,33);
    coinArc(36,7,3); put('cloudplat',8,36); put('cloudplat',8,37);
    put('cloudplat',7,42); put('cloudplat',7,43); put('coin',5,42); coinRow(3,42,4);
    ground(48,58);
    items.push({t:'checkpoint',r:11,c:52});
    put('cloudplat',9,62); put('cloudplat',9,63);
    put('cloudplat',8,67); put('qstar',6,67);
    put('bee',5,72); put('cloudplat',9,72); put('cloudplat',9,73);
    put('cloudplat',7,78); put('cloudplat',7,79); coinRow(5,78,2);
    put('cloudplat',9,84); put('cloudplat',9,85); put('bee',6,84);
    ground(90,100); put('grumpo',11,94);
    put('cloudplat',9,104); put('cloudplat',9,105);
    put('cloudplat',7,110); put('cloudplat',7,111); put('coin',5,110);
    put('cloudplat',9,116); put('cloudplat',9,117); put('bee',6,116);
    put('cloudplat',8,122); put('cloudplat',8,123); coinRow(6,122,2);
    ground(128,140); put('grumpo',11,132); put('q',8,136);
    put('cloudplat',9,144); put('cloudplat',9,145);
    put('cloudplat',8,150); put('cloudplat',8,151); put('coin',6,150);
    put('bee',5,156); put('cloudplat',10,156); put('cloudplat',10,157);
    ground(162,209);
    items.push({t:'flag',r:11,c:170});
    coinArc(175,8,4); put('grumpo',11,180); put('q',8,186);
  }
  return {grid:g, items:items};
}

// ---------------- game scene ----------------
var player, solids, qblocks, coins, enemies, shells, stars, flagParts, decor;
var cursors, keys, hud = {}, state, cam, levelData, touchUI;

var GameScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){ Phaser.Scene.call(this, {key:'game'}); },
  init: function(data){ this.__level = (data && data.level) || 0; },

  preload: function(){
    var L=this.load;
    L.image('ground','assets/nes_tile_ground.png'); L.image('dirt','assets/nes_tile_dirt.png'); L.image('brick','assets/nes_tile_brick.png');
    L.image('q','assets/nes_block.png'); L.image('used','assets/nes_used.png');
    L.image('hard','assets/nes_tile_hard.png');
    L.image('pipeTL','assets/nes_tile_pipetl.png'); L.image('pipeTR','assets/nes_tile_pipetr.png');
    L.image('pipeL','assets/nes_tile_pipel.png'); L.image('pipeR','assets/nes_tile_piper.png');
    L.image('coin','assets/nes_coin.png'); L.image('star','assets/nes_star.png');
    L.image('shell','assets/nes_shell.png');
    L.image('hero_idle','assets/nes_hero_idle.png'); L.image('hero_runA','assets/nes_hero_runA.png');
    L.image('hero_runB','assets/nes_hero_runB.png'); L.image('hero_jump','assets/nes_hero_jump.png');
    L.image('grumpo','assets/nes_grumpo.png'); L.image('snail','assets/nes_snail.png');
    L.image('bee','assets/nes_bee.png');
    L.image('cloud','assets/nes_cloud.png'); L.image('hill','assets/nes_hill.png'); L.image('bush','assets/nes_bush.png');
    ['jump','coin','stomp','bump','kick','powerup','death','flag','checkpoint','oneup','break','firework'].forEach(function(s){
      L.audio('sfx_'+s,'assets/sfx_'+s+'.wav');
    });
    L.audio('music','assets/music_theme.wav');
    // particle texture
    var gph = this.make.graphics({x:0,y:0,add:false});
    gph.fillStyle(0xffffff,1); gph.fillCircle(8,8,8);
    gph.generateTexture('puff',16,16); gph.destroy();
  },

  create: function(){
    var scene=this;
    state = window.__state = { hearts:3, coins:window.__carryCoins||0, score:window.__carryScore||0, time:300, started:false, over:false, won:false,
              invuln:0, starT:0, respawn:{x:2*TILE+16,y:11*TILE}, deaths:0, maxCombo:0, level:(this.__level||0), levelName:(LEVELS[this.__level||0]||LEVELS[0]).name };
    window.__carryScore=0; window.__carryCoins=0;
    touchState.left=touchState.right=touchState.jump=touchState.run=false;
    var levelIdx = this.__level || 0;
    levelData = buildLevel(levelIdx);
    window.__levelData = levelData;
    var theme = LEVELS[levelIdx] || LEVELS[0];
    this.physics.world.setBounds(0,0,GRID_W,GRID_H+400);

    // sky
    this.cameras.main.setBackgroundColor(theme.sky);
    decor = this.add.group();
    solids = this.physics.add.staticGroup();
    qblocks = this.physics.add.staticGroup();
    coins = this.physics.add.staticGroup();
    enemies = this.add.group(); shells = this.add.group(); stars = this.add.group();
    flagParts = {};

    levelData.items.forEach(function(it){
      var x=it.c*TILE, y=it.r*TILE;
      var spr;
      switch(it.t){
        case 'cloudplat': { var cp = solids.create(x,y,'cloud').setOrigin(0).setScale(2); cp.refreshBody(); break; }
        case 'ground': solids.create(x,y,'ground').setOrigin(0).setScale(2).refreshBody(); break;
        case 'dirt': solids.create(x,y,'dirt').setOrigin(0).setScale(2).refreshBody(); break;
        case 'brick': { var br = qblocks.create(x,y,'brick').setOrigin(0).setScale(2); br.refreshBody(); br.blockType='brick'; br.baseY=y; br.bumping=false; break; }
        case 'hard': solids.create(x,y,'hard').setOrigin(0).setScale(2).refreshBody(); break;
        case 'pipeTL': solids.create(x,y,'pipeTL').setOrigin(0).setScale(2).refreshBody(); break;
        case 'pipeTR': solids.create(x,y,'pipeTR').setOrigin(0).setScale(2).refreshBody(); break;
        case 'pipeL': solids.create(x,y,'pipeL').setOrigin(0).setScale(2).refreshBody(); break;
        case 'pipeR': solids.create(x,y,'pipeR').setOrigin(0).setScale(2).refreshBody(); break;
        case 'q': case 'qstar': case 'q1up': {
          var b = qblocks.create(x,y,'q').setOrigin(0).setScale(2);
          b.refreshBody(); b.blockType=it.t; b.baseY=y; b.bumping=false; break; }
        case 'coin': {
          var cn = coins.create(x+16,y+16,'coin');
          cn.setScale(2); cn.refreshBody(); cn.baseY=y+16;
          scene.tweens.add({targets:cn, y:y+10, duration:700, yoyo:true, repeat:-1, ease:'Sine.easeInOut', delay:(x%97)*7});
          break; }
        case 'grumpo': spawnEnemy(scene,'grumpo',x+16,y+8); break;
        case 'snail': spawnEnemy(scene,'snail',x+16,y+4); break;
        case 'bee': spawnEnemy(scene,'bee',x+16,y+16); break;
        case 'cloud': decor.create(x,y,'cloud').setOrigin(0).setScale(4).setScrollFactor(0.35).setDepth(-2); break;
        case 'hill': decor.create(x,y+TILE,'hill').setOrigin(0,1).setScale(5).setScrollFactor(0.6).setDepth(-1); break;
        case 'bush': decor.create(x,y+TILE,'bush').setOrigin(0,1).setScale(5).setDepth(-1); break;
        case 'flag': buildFlag(scene,x+8,y+TILE); break;
        case 'checkpoint': buildCheckpoint(scene,x+16,y+TILE); break;
      }
    });

    // theme tint + decor
    if(theme.tint){
      solids.getChildren().forEach(function(s){ s.setTint(theme.tint); });
      qblocks.getChildren().forEach(function(s){ s.setTint(theme.tint); });
    }
    if(theme.decor==='night'){
      var ng = this.add.graphics().setScrollFactor(0).setDepth(-3);
      ng.fillStyle(0xffffff,1);
      for(var ns=0;ns<60;ns++){ ng.fillRect((ns*167)%960, (ns*89)%300, 2, 2); }
      ng.fillStyle(0xfff9c9,1); ng.fillCircle(830,80,26);
      ng.fillStyle(0x151538,1); ng.fillCircle(842,74,22);
    }
    if(theme.decor==='cave'){
      var cg = this.add.graphics().setDepth(-1);
      cg.fillStyle(0x3a3a4a,1);
      for(var st2=0;st2<26;st2++){ var sx2=st2*260+80, sh=40+(st2*53)%70;
        cg.fillTriangle(sx2,0,sx2+34,0,sx2+17,sh); }
      cg.setScrollFactor(0.85);
    }
    if(theme.decor==='sky'){
      for(var sc2=0;sc2<14;sc2++){ decor.create((sc2*490)%6400,(sc2*97)%220,'cloud').setOrigin(0).setScale(4).setScrollFactor(0.3).setDepth(-2).setAlpha(0.9); }
    }

    // player
    player = this.physics.add.sprite(state.respawn.x, state.respawn.y, 'hero_idle');
    player.setScale(2); player.setDepth(5); window.__player=player;
    player.body.setSize(13,12); player.body.setOffset(1.5,11);
    player.body.setMaxVelocity(420,1250);
    player.setCollideWorldBounds(false);
    player.anim='idle'; player.facing=1; player.runT=0;
    player.coyoteT=0; player.bufferT=-1; player.jumpHeld=false;

    cam = this.cameras.main;
    cam.setBounds(0,0,GRID_W,GRID_H);
    cam.startFollow(player,true,0.12,0.12);
    cam.setDeadzone(180,120);

    this.physics.add.collider(player, solids);
    this.physics.add.collider(player, qblocks, hitBlock, hitBlockProc, this);
    this.physics.add.overlap(player, coins, collectCoin, null, this);
    this.physics.add.overlap(player, flagParts.zone, winLevel, null, this);
    this.physics.add.overlap(player, flagParts.cpZone, hitCheckpoint, null, this);

    enemies.getChildren().forEach(function(e){
      scene.physics.add.collider(e, solids);
      scene.physics.add.collider(e, qblocks);
    });
    this.physics.add.overlap(player, enemies, touchEnemy, null, this);
    this.physics.add.collider(shells, solids);
    this.physics.add.collider(shells, qblocks);
    this.physics.add.overlap(player, shells, touchShell, null, this);
    this.physics.add.collider(stars, solids);
    this.physics.add.overlap(player, stars, collectStar, null, this);
    this.physics.add.overlap(shells, enemies, shellHitsEnemy, null, this);

    buildHUD(this);
    buildTouch(this);

    cursors = this.input.keyboard.createCursorKeys();
    keys = this.input.keyboard.addKeys('W,A,S,D,SHIFT,SPACE,P,ESC');
    this.input.keyboard.on('keydown-P', function(){ togglePause(scene); });
    this.input.keyboard.on('keydown-ESC', function(){ togglePause(scene); });

    titleOverlay(this);
  },

  update: function(time, delta){
    if(!state.started || state.over || state.paused) return;
    var dt = Math.min(delta,50)/1000;
    updatePlayer(this,dt);
    updateEnemies(this,dt);
    updateHUD(this,dt);
    if(player.y > GRID_H+80) fallDeath(this);
  }
});

// ---------------- helpers ----------------
function spawnEnemy(scene,type,x,y){
  var e = scene.physics.add.sprite(x,y,type);
  e.etype=type; e.dir=-1; e.setDepth(4); e.dead=false;
  if(type==='grumpo'){ e.setScale(2); e.body.setSize(14,13); e.speed=60; }
  if(type==='snail'){ e.setScale(2); e.body.setSize(14,9); e.speed=45; }
  if(type==='bee'){ e.setScale(2); e.body.allowGravity=false; e.body.setSize(13,7); e.speed=80; e.baseY=y; e.wob=Math.random()*6; }
  e.setVelocityX(-e.speed);
  var th = LEVELS[(scene.__level||0)] || LEVELS[0];
  if(th.etint) e.setTint(th.etint);
  enemies.add(e);
  return e;
}

function buildFlag(scene,x,groundY){
  var poleH = 7*TILE;
  var g = scene.add.graphics();
  g.fillStyle(0x2e8b3a,1); g.fillRect(x-3, groundY-poleH, 6, poleH);
  g.fillStyle(0xffd23f,1); g.fillCircle(x, groundY-poleH, 8);
  var flag = scene.add.triangle(x-4, groundY-poleH+30, 0,0, 44,18, 0,36, 0xd23c32, 1).setOrigin(0,0.5);
  var zone = scene.add.zone(x, groundY-poleH/2).setSize(40,poleH);
  scene.physics.add.existing(zone,true);
  flagParts.zone = zone; flagParts.flag = flag; flagParts.x=x; flagParts.groundY=groundY;
}

function buildCheckpoint(scene,x,groundY){
  var poleH = 4*TILE;
  var g = scene.add.graphics();
  g.fillStyle(0x888888,1); g.fillRect(x-2, groundY-poleH, 4, poleH);
  var flag = scene.add.triangle(x+2, groundY-poleH+22, 0,0, 34,14, 0,28, 0x999999, 1).setOrigin(0,0.5);
  var zone = scene.add.zone(x, groundY-poleH/2).setSize(36,poleH);
  scene.physics.add.existing(zone,true);
  flagParts.cpZone = zone; flagParts.cpFlag = flag; flagParts.cpX=x; flagParts.cpY=groundY; flagParts.cpDone=false;
}

function hitCheckpoint(pl, zone){
  var scene = pl.scene;
  if(flagParts.cpDone) return;
  flagParts.cpDone = true;
  flagParts.cpFlag.setFillStyle(0xff7f1f,1);
  state.respawn = {x:flagParts.cpX, y:flagParts.cpY-60};
  safePlay(scene,'sfx_checkpoint',{volume:0.6});
  floatText(scene, flagParts.cpX, flagParts.cpY-140, "CHECKPOINT !", "#ffd23f");
}

function floatText(scene,x,y,txt,color){
  var t = scene.add.text(x,y,txt,{fontFamily:'Arial Black',fontSize:'22px',color:color||'#fff',stroke:'#000',strokeThickness:4}).setOrigin(0.5).setDepth(20);
  scene.tweens.add({targets:t,y:y-50,alpha:0,duration:1000,onComplete:function(){t.destroy();}});
}

// ---------------- blocks & pickups ----------------
function hitBlockProc(pl, block){ return !block.bumping; }
function hitBlock(pl, block){
  var scene = pl.scene;
  if(!(pl.body.touching.up && block.body.touching.down)) return; // side/top contact: solid only, no bump
  block.bumping = true;
  safePlay(scene,'sfx_bump',{volume:0.5});
  scene.tweens.add({ targets:block, y:block.baseY-12, duration:90, yoyo:true,
    onComplete:function(){ block.y=block.baseY; block.bumping=false; } });
  if(block.blockType==='q1up'){
    block.blockType='used'; block.setTexture('used');
    state.hearts=3;
    safePlay(scene,'sfx_oneup',{volume:0.6});
    floatText(scene, block.x+16, block.y-24, "1UP !", "#7dff7d");
  } else if(block.blockType==='q' || block.blockType==='qstar'){
    var isStar = block.blockType==='qstar';
    block.blockType='used'; block.setTexture('used');
    if(isStar){
      var st = scene.physics.add.sprite(block.x+16, block.y-30, 'nes_star');
      st.setScale(2); st.setBounce(0.9); st.setVelocity(90,-380); st.body.setSize(12,12);
      stars.add(st);
      safePlay(scene,'sfx_powerup',{volume:0.55});
    } else {
      popCoin(scene, block.x+16, block.y-10);
    }
    bumpEnemiesAbove(scene, block);
  } else if(block.blockType==='brick'){
    bumpEnemiesAbove(scene, block);
  }
}

function bumpEnemiesAbove(scene, block){
  var bx=block.x+16, by=block.y-6;
  enemies.getChildren().forEach(function(e){
    if(!e.dead && Math.abs(e.x-bx)<40 && e.y < block.y && e.y > block.y-50){
      killEnemy(scene,e,true); safePlay(scene,'sfx_kick',{volume:0.5});
    }
  });
}

function popCoin(scene,x,y){
  var c = scene.add.image(x,y,'nes_coin').setScale(2).setDepth(6);
  safePlay(scene,'sfx_coin',{volume:0.5});
  addCoin(scene, x, y-24);
  scene.tweens.add({targets:c, y:y-70, duration:220, ease:'Quad.easeOut', onComplete:function(){
    scene.tweens.add({targets:c, y:y+6, alpha:0, duration:160, onComplete:function(){c.destroy();}});
  }});
}

function addCoin(scene,x,y){
  state.coins++; state.score+=200;
  if(state.coins>=100){ state.coins-=100; if(state.hearts<3) state.hearts++;
    safePlay(scene,'sfx_oneup',{volume:0.6}); floatText(scene,x,y,"1UP !","#7dff7d"); }
}

function collectCoin(pl, coin){
  safePlay(coin.scene,'sfx_coin',{volume:0.45});
  addCoin(coin.scene, coin.x, coin.y);
  coin.destroy();
}

function collectStar(pl, st){
  var scene = st.scene;
  st.destroy();
  state.starT = 8;
  safePlay(scene,'sfx_powerup',{volume:0.6});
  floatText(scene, pl.x, pl.y-60, "INVINCIBLE !", "#ffd23f");
  pl.scene.tweens.add({targets:pl, alpha:0.4, duration:120, yoyo:true, repeat:state.starT*4});
}

// ---------------- enemies ----------------
function updateEnemies(scene, dt){
  enemies.getChildren().forEach(function(e){
    if(e.dead) return;
    if(e.etype==='bee'){
      e.wob += dt*4;
      e.y = e.baseY + Math.sin(e.wob)*24;
      if(e.body.velocity.x===0) { e.dir*=-1; e.setVelocityX(e.dir*e.speed); }
      e.setFlipX(e.dir>0);
    } else {
      var aheadX = e.x + e.dir*(e.displayWidth/2+6);
      var belowY = e.y + e.displayHeight/2 + 8;
      var col = Math.floor(aheadX/TILE), row = Math.floor(belowY/TILE);
      var noGround = !(row>=0&&row<LH&&col>=0&&col<LW&&levelData.grid[row]&&isSolid(levelData.grid[row][col]));
      if(noGround || (e.dir<0&&e.body.blocked.left) || (e.dir>0&&e.body.blocked.right)){
        e.dir*=-1;
      }
      e.setVelocityX(e.dir*e.speed);
      e.setFlipX(e.dir>0);
      if(e.etype==='grumpo') e.angle = Math.sin(scene.time.now/90)*4;
    }
    if(e.x < cam.scrollX-200) e.destroy();
  });
  shells.getChildren().forEach(function(s){
    if(s.moving && (s.body.blocked.left||s.body.blocked.right)){ s.dir*=-1; s.setVelocityX(s.dir*520); }
    if(s.y>GRID_H+100) s.destroy();
  });
  stars.getChildren().forEach(function(st){ if(st.y>GRID_H+100) st.destroy(); });
}

function isSolid(t){ return t && t!=='coin' && t!=='cloud' && t!=='hill' && t!=='bush'; }

function touchEnemy(pl, e){
  var scene = pl.scene;
  if(e.dead) return;
  if(state.starT>0){ killEnemy(scene,e,true); safePlay(scene,'sfx_kick',{volume:0.5}); return; }
  var stomp = pl.body.velocity.y>100 && pl.y < e.y - e.displayHeight*0.2;
  if(stomp){
    if(e.etype==='snail'){
      e.dead=true; e.destroy();
      var sh = scene.physics.add.sprite(e.x, e.y+6, 'nes_shell');
      sh.setScale(2); sh.body.setSize(14,6); sh.moving=false; sh.dir=0; sh.setDepth(4);
      shells.add(sh);
    } else killEnemy(scene,e,false);
    safePlay(scene,'sfx_stomp',{volume:0.55});
    state.score += 100;
    var bounce = pl.jumpHeld ? JUMPV*0.75 : -520;
    pl.setVelocityY(bounce);
    puff(scene, e.x, e.y);
  } else hurt(scene, pl, e.x < pl.x ? 1 : -1);
}

function killEnemy(scene,e,flipped){
  if(e.dead) return;
  e.dead=true; state.score += flipped?200:100;
  var corpse = scene.add.image(e.x, e.y, e.texture.key).setScale(e.scaleX).setDepth(3);
  corpse.setFlipY(true);
  scene.tweens.add({targets:corpse, y:e.y-(flipped?120:60), alpha:0, duration:600, ease:'Quad.easeOut',
    onComplete:function(){corpse.destroy();}});
  e.destroy();
}

function touchShell(pl, sh){
  var scene = pl.scene;
  var stomp = pl.body.velocity.y>0 && pl.y < sh.y-10;
  if(stomp){
    if(sh.moving){ sh.moving=false; sh.setVelocityX(0); safePlay(scene,'sfx_stomp',{volume:0.5}); }
    else kickShell(scene, pl, sh);
    pl.setVelocityY(pl.jumpHeld ? JUMPV*0.75 : -520);
    return;
  }
  if(!sh.moving){ kickShell(scene, pl, sh); }
  else hurt(scene, pl, sh.x < pl.x ? 1 : -1);
}

function kickShell(scene, pl, sh){
  sh.moving=true; sh.dir = pl.x < sh.x ? 1 : -1;
  sh.setVelocityX(sh.dir*520);
  safePlay(scene,'sfx_kick',{volume:0.55});
}

function shellHitsEnemy(sh, e){
  if(sh.moving && !e.dead){ killEnemy(sh.scene, e, true); safePlay(sh.scene,'sfx_kick',{volume:0.5}); state.score+=200; }
}

function puff(scene,x,y){
  var p = scene.add.particles(x,y,'puff',{speed:{min:40,max:120}, scale:{start:0.8,end:0},
    lifespan:350, quantity:6, tint:0xffffff});
  scene.time.delayedCall(400,function(){p.destroy();});
}

// ---------------- damage / death ----------------
function hurt(scene, pl, dir){
  if(state.invuln>0 || state.starT>0) return;
  state.hearts--;
  safePlay(scene,'sfx_death',{volume:0.4});
  if(state.hearts<=0){ die(scene,pl); return; }
  state.invuln = 1.5;
  pl.setVelocity(dir*220,-420);
  scene.tweens.add({targets:pl, alpha:0.3, duration:120, yoyo:true, repeat:6,
    onComplete:function(){ pl.alpha=1; }});
  scene.cameras.main.shake(150,0.008);
}

function fallDeath(scene){ state.hearts=0; die(scene,player); }
function die(scene, pl){
  if(state.over) return;
  state.over=true; state.deaths++;
  safePlay(scene,'sfx_death',{volume:0.6});
  pl.setVelocity(0,-650); pl.body.checkCollision.none=true;
  scene.tweens.add({targets:pl, y:pl.y+600, duration:1400, delay:600, ease:'Quad.easeIn',
    onComplete:function(){ respawn(scene); }});
}

function respawn(scene){
  player.body.checkCollision.none=false;
  player.setPosition(state.respawn.x, state.respawn.y-40);
  player.setVelocity(0,0); player.alpha=1;
  state.hearts=3; state.invuln=2; state.starT=0; state.over=false;
  state.time=300;
  cam.centerOn(player.x, player.y);
  scene.tweens.add({targets:player, alpha:0.3, duration:120, yoyo:true, repeat:7,
    onComplete:function(){ player.alpha=1; }});
}

// ---------------- flag / win ----------------
function winLevel(pl, zone){
  var scene = pl.scene;
  if(state.won) return;
  state.won=true; state.over=true;
  scene.sound.stopAll();
  safePlay(scene,'sfx_flag',{volume:0.6});
  pl.setVelocity(0,0); pl.body.allowGravity=false;
  pl.x = flagParts.x-14; pl.setTexture('hero_idle');
  var bonus = Math.ceil(state.time)*10;
  state.score += 1000 + bonus;
  window.__best = Math.max(window.__best||0, state.score);
  window.__world = Math.max(window.__world||0, state.level+1);
  ytScore(window.__best);
  ytSave();
  scene.tweens.add({targets:pl, y:flagParts.groundY-50, duration:900, ease:'Linear',
    onComplete:function(){
      fireworks(scene);
      scene.time.delayedCall(1200, function(){ resultsPanel(scene, bonus); });
    }});
}

function fireworks(scene){
  safePlay(scene,'sfx_firework',{volume:0.5});
  for(var i=0;i<5;i++){
    var x = player.x-150+Math.random()*300, y = player.y-180-Math.random()*120;
    var p = scene.add.particles(x,y,'puff',{speed:{min:80,max:200}, scale:{start:1,end:0},
      lifespan:700, quantity:14, tint:[0xff7f1f,0xffd23f,0x7dff7d,0x5c94fc,0xff5c8a]});
    scene.time.delayedCall(900,function(pp){return function(){pp.destroy();};}(p));
  }
}

function resultsPanel(scene, bonus){
  var cx = cam.width/2, cy = cam.height/2;
  var p = scene.add.rectangle(cx,cy,460,380,0x1a1a2e,0.92).setScrollFactor(0).setDepth(50).setStrokeStyle(4,0xffd23f);
  var t1 = scene.add.text(cx,cy-150,"NIVEAU TERMINE !",{fontFamily:'Arial Black',fontSize:'34px',color:'#ffd23f'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
  var stars = 0;
  if(state.time>=210) stars++;
  if(state.coins>=25) stars++;
  if(state.deaths===0) stars++;
  var starStr = "";
  for(var i=0;i<3;i++) starStr += i<stars ? "★" : "☆";
  var t2 = scene.add.text(cx,cy-90,starStr,{fontSize:'52px',color:'#ffd23f'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
  var lines = "Pieces : "+state.coins+"\nBonus temps : +"+bonus+"\nScore : "+state.score;
  var t3 = scene.add.text(cx,cy,lines,{fontFamily:'Arial Black',fontSize:'22px',color:'#fff',align:'center'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
  var btn = scene.add.text(cx,cy+110,"REJOUER",{fontFamily:'Arial Black',fontSize:'26px',color:'#7dff7d'}).setOrigin(0.5).setScrollFactor(0).setDepth(51)
    .setInteractive({useHandCursor:true});
  btn.on('pointerdown', function(){ scene.scene.restart(); });
  if(state.level < LEVELS.length-1){
    var nb = scene.add.text(cx,cy+160,"MONDE SUIVANT >>",{fontFamily:'Arial Black',fontSize:'26px',color:'#5cb3ff'}).setOrigin(0.5).setScrollFactor(0).setDepth(51)
      .setInteractive({useHandCursor:true});
    nb.on('pointerdown', function(){
      window.__carryScore = state.score; window.__carryCoins = state.coins;
      scene.scene.restart({level: state.level+1});
    });
  } else {
    scene.add.text(cx,cy+160,"TOUS LES MONDES TERMINES !",{fontFamily:'Arial Black',fontSize:'22px',color:'#ffd23f'}).setOrigin(0.5).setScrollFactor(0).setDepth(51);
  }
}

// ---------------- player ----------------
function updatePlayer(scene, dt){
  var onGround = player.body.blocked.down || player.body.touching.down;
  if(onGround) player.coyoteT = COYOTE/1000; else player.coyoteT -= dt;
  if(state.invuln>0) state.invuln-=dt;
  if(state.starT>0){ state.starT-=dt; player.setTint(Phaser.Display.Color.HSVToRGB((scene.time.now/600)%1,0.6,1).color); }
  else player.clearTint();

  if(window.__auto){ var onG = player.body.blocked.down||player.body.touching.down;
    touchState.right=true; touchState.run=true;
    var aheadCol = Math.floor((player.x+42)/TILE);
    var footRow = Math.floor((player.y+16)/TILE)+1;
    var groundAhead = false;
    for(var rr=Math.max(0,footRow); rr<LH; rr++){ if(isSolid(levelData.grid[rr][aheadCol])){ groundAhead=true; break; } }
    var enemyNear = enemies.getChildren().some(function(e){ return !e.dead && e.x>player.x-10 && e.x<player.x+64 && Math.abs(e.y-player.y)<60; });
    if(onG && (!groundAhead || enemyNear || player.body.blocked.right || player.body.touching.right)) window.__autoHold = scene.time.now+300;
    var holdActive = window.__autoHold && scene.time.now < window.__autoHold;
    touchState.jump = holdActive && (!player.jumpHeld || (player.isJumping && player.body.velocity.y<0));
  }
  var left = cursors.left.isDown || keys.A.isDown || touchState.left;
  var right = cursors.right.isDown || keys.D.isDown || touchState.right;
  var run = cursors.shift.isDown || keys.SHIFT.isDown || touchState.run;
  var jump = cursors.up.isDown || cursors.space.isDown || keys.W.isDown || keys.SPACE.isDown || touchState.jump;

  var max = run ? MAXRUN : MAXWALK;
  if(left){ player.body.velocity.x = Math.max(player.body.velocity.x - ACCEL*dt, -max); player.facing=-1; }
  else if(right){ player.body.velocity.x = Math.min(player.body.velocity.x + ACCEL*dt, max); player.facing=1; }
  else {
    var v = player.body.velocity.x;
    var s = Math.sign(v);
    v -= s*DECEL*dt;
    if(Math.sign(v)!==s) v=0;
    player.body.velocity.x = v;
  }
  player.setFlipX(player.facing<0);

  if(jump && !player.jumpHeld){ player.bufferT = BUFFER/1000; }
  else player.bufferT -= dt;
  player.jumpHeld = jump;

  // ledge mantle: while rising flush against a wall, help the player over its top corner
  if(player.isJumping && player.body.velocity.y<=0 && (player.body.blocked.right||player.body.touching.right||player.body.blocked.left||player.body.touching.left)){
    var mdir = (player.body.blocked.right||player.body.touching.right) ? 1 : -1;
    var wc = Math.floor((mdir>0 ? player.body.x+player.body.width+2 : player.body.x-2)/TILE);
    if(wc>=0 && wc<LW){
      var topR=-1;
      for(var wr=0; wr<LH; wr++){ if(isSolid(levelData.grid[wr][wc])){ topR=wr; break; } }
      if(topR>0 && !isSolid(levelData.grid[topR-1][wc])){
        var headY = player.body.y, wallTop = topR*TILE;
        if(headY > wallTop-10 && headY < wallTop+48){
          player.y -= (headY-wallTop)+player.body.height+3;
          player.x += mdir*7;
          player.body.velocity.y = Math.min(player.body.velocity.y, -100);
        }
      }
    }
  }
  // pre-collision clamp: while rising, never let the body penetrate a wall horizontally
  if(player.isJumping && player.body.velocity.y<=0){
    var dir = player.body.velocity.x>0 ? 1 : (player.body.velocity.x<0 ? -1 : 0);
    if(dir!==0){
      var edge = dir>0 ? player.body.x+player.body.width : player.body.x;
      var ncol = Math.floor((edge + dir*(Math.abs(player.body.velocity.x)*dt+2))/TILE);
      var r0 = Math.floor(player.body.y/TILE), r1 = Math.floor((player.body.y+player.body.height-1)/TILE);
      var hitW = false;
      for(var rr=r0; rr<=r1; rr++){ if(rr>=0&&rr<LH&&ncol>=0&&ncol<LW&&isSolid(levelData.grid[rr][ncol])){ hitW=true; break; } }
      if(hitW){
        var wallEdge = dir>0 ? ncol*TILE : (ncol+1)*TILE;
        var target = dir>0 ? wallEdge-player.body.width-1 : wallEdge+1;
        player.x += target - player.body.x;
        player.body.velocity.x = 0;
      }
    }
  }
  if(onGround) player.isJumping=false;
  if(player.bufferT>0 && player.coyoteT>0){
    player.setVelocityY(JUMPV);
    player.coyoteT=0; player.bufferT=-1; player.isJumping=true;
    safePlay(scene,'sfx_jump',{volume:0.4});
    puff(scene, player.x, player.y+28);
  }
  // no wall-grinding while rising: pressed against a wall mid-jump, stop pushing into it
  if(player.isJumping && player.body.velocity.y<0){
    if((player.body.blocked.right||player.body.touching.right) && player.body.velocity.x>0){ player.body.velocity.x=0; player.x-=1.5; }
    else if((player.body.blocked.left||player.body.touching.left) && player.body.velocity.x<0){ player.body.velocity.x=0; player.x+=1.5; }
  }
  if(player.isJumping && !jump && player.body.velocity.y < 0) player.body.velocity.y *= Math.max(1 - 6*dt, 0);
  if(!onGround && player.body.velocity.y>=0){
    var pcol = Math.floor(player.x/TILE);
    var pbot = player.body.y + player.body.height;
    var prow = Math.floor(pbot/TILE);
    for(var r2=Math.max(0,prow); r2<LH; r2++){
      if(isSolid(levelData.grid[r2][pcol])){
        var surf = r2*TILE;
        if(surf>=pbot-0.5 && surf-pbot<=14){ player.y += (surf-pbot)+1; player.setVelocityY(0); player.coyoteT = COYOTE/1000; }
        break;
      }
    }
  }
  if(player.x<14){ player.x=14; if(player.body.velocity.x<0) player.body.velocity.x=0; }
  if(player.x>GRID_W-14){ player.x=GRID_W-14; if(player.body.velocity.x>0) player.body.velocity.x=0; }
  if(player.body.velocity.y > 0) player.body.gravity.y = 700; else player.body.gravity.y = 0;

  // animation
  var anim = 'idle';
  if(!onGround) anim='jump';
  else if(Math.abs(player.body.velocity.x)>40) anim = (Math.floor(scene.time.now/110)%2===0)?'runA':'runB';
  if(anim!==player.anim){ player.anim=anim; player.setTexture('hero_'+anim); }
  // squash & stretch
  var sx=2, sy=2;
  if(!onGround){ var stretch = Math.min(Math.abs(player.body.velocity.y)/1600,0.35); sy=2+stretch*1.3; sx=2-stretch*0.7; }
  player.setScale(sx,sy);
  if(onGround && Math.abs(player.body.velocity.x)>MAXWALK+20 && Math.random()<0.1) puff(scene,player.x,player.y+30);
}

// ---------------- HUD / touch / title ----------------
function buildHUD(scene){
  var s = {fontFamily:'Arial Black', fontSize:'24px', color:'#fff', stroke:'#000', strokeThickness:4};
  hud.hearts = scene.add.text(16,12,"♥♥♥",{fontSize:'30px',color:'#ff5c8a',stroke:'#000',strokeThickness:4}).setScrollFactor(0).setDepth(40);
  hud.coinIcon = scene.add.image(26,66,'coin').setScale(1.5).setScrollFactor(0).setDepth(40);
  hud.coins = scene.add.text(48,52,"x 0",s).setScrollFactor(0).setDepth(40);
  hud.score = scene.add.text(16,86,"SCORE 0",{fontFamily:'Arial Black',fontSize:'20px',color:'#fff',stroke:'#000',strokeThickness:4}).setScrollFactor(0).setDepth(40);
  hud.time = scene.add.text(cam.width-150,12,"300",{fontFamily:'Arial Black',fontSize:'30px',color:'#fff',stroke:'#000',strokeThickness:4}).setScrollFactor(0).setDepth(40);
  hud.level = scene.add.text(cam.width/2,12,"MONDE "+(state.level+1),{fontFamily:'Arial Black',fontSize:'20px',color:'#ffd23f',stroke:'#000',strokeThickness:4}).setOrigin(0.5,0).setScrollFactor(0).setDepth(40);
}

function updateHUD(scene, dt){
  state.time -= dt;
  if(state.time<=0){ state.time=0; die(scene,player); return; }
  var h=""; for(var i=0;i<state.hearts;i++) h+="♥";
  hud.hearts.setText(h);
  hud.coins.setText("x "+state.coins);
  hud.score.setText("SCORE "+Math.round(state.score));
  hud.time.setText(""+Math.ceil(state.time));
  hud.time.setColor(state.time<60 ? '#ff5c5c' : '#ffffff');
  hud.time.x = cam.width - 150;
}

var touchState = {left:false,right:false,jump:false,run:false};
var pauseUI = null;
function togglePause(scene){
  if(!state.started || state.over) return;
  state.paused = !state.paused;
  if(state.paused){
    scene.physics.pause();
    scene.tweens.pauseAll();
    try{ scene.sound.pauseAll(); }catch(e){}
    var cx=cam.width/2, cy=cam.height/2;
    var ov = scene.add.rectangle(cx,cy,cam.width,cam.height,0x1a1a2e,0.7).setScrollFactor(0).setDepth(80);
    var t = scene.add.text(cx,cy,"PAUSE",{fontFamily:'Arial Black',fontSize:'48px',color:'#ffd23f',stroke:'#000',strokeThickness:6}).setOrigin(0.5).setScrollFactor(0).setDepth(81);
    var t2 = scene.add.text(cx,cy+60,"P / echap ou touche pour reprendre",{fontFamily:'Arial',fontSize:'18px',color:'#fff'}).setOrigin(0.5).setScrollFactor(0).setDepth(81);
    ov.setInteractive();
    ov.on('pointerdown', function(){ togglePause(scene); });
    pauseUI = [ov,t,t2];
  } else {
    if(pauseUI){ pauseUI.forEach(function(o){o.destroy();}); pauseUI=null; }
    try{ scene.sound.resumeAll(); }catch(e){}
    scene.tweens.resumeAll();
    scene.physics.resume();
  }
}
function buildTouch(scene){
  if(!scene.sys.game.device.input.touch) return;
  scene.input.addPointer(3);
  var w=cam.width, h=cam.height;
  var held = {};
  function btn(x,y,label,key){
    var c = scene.add.container(x,y).setScrollFactor(0).setDepth(60);
    var b = scene.add.circle(0,0,52,0xffffff,0.18);
    var t = scene.add.text(0,0,label,{fontSize: key==='run'?'18px':'30px', fontFamily:'Arial Black', color:'#fff'}).setOrigin(0.5);
    c.add([b,t]);
    b.setInteractive();
    b.pid = null;
    b.on('pointerdown',function(p){ if(b.pid===null){ b.pid=p.id; touchState[key]=true; b.setFillStyle(0xffffff,0.35); } });
    function release(p){ if(b.pid===p.id){ b.pid=null; touchState[key]=false; b.setFillStyle(0xffffff,0.18); } }
    b.on('pointerup',release);
    b.on('pointerupoutside',release);
    b.posKey=key; b.heldKey=key;
    held[key]=b;
    return b;
  }
  touchUI = [ btn(80,h-90,"\u25C0",'left'), btn(200,h-90,"\u25B6",'right'),
              btn(w-80,h-90,"A",'jump'), btn(w-200,h-90,"B",'run') ];
  // global fallback: finger lifted anywhere releases its button
  scene.input.on('pointerup', function(p){
    for(var k in held){ var b=held[k]; if(b.pid===p.id){ b.pid=null; touchState[k]=false; b.setFillStyle(0xffffff,0.18); } }
  });
  // pause button (top-right)
  var pb = scene.add.circle(cam.width-40,40,28,0xffffff,0.18).setScrollFactor(0).setDepth(60).setInteractive();
  scene.add.text(cam.width-40,40,"II",{fontSize:'18px',fontFamily:'Arial Black',color:'#fff'}).setOrigin(0.5).setScrollFactor(0).setDepth(61);
  pb.on('pointerdown', function(){ togglePause(scene); });
  touchUI.push(pb);
  scene.scale.on('resize', function(){
    var w2=scene.scale.width, h2=scene.scale.height;
    touchUI.forEach(function(b){
      if(b.heldKey==='left') b.parentContainer.setPosition(80,h2-90);
      else if(b.heldKey==='right') b.parentContainer.setPosition(200,h2-90);
      else if(b.heldKey==='jump') b.parentContainer.setPosition(w2-80,h2-90);
      else if(b.heldKey==='run') b.parentContainer.setPosition(w2-200,h2-90);
    });
    pb.setPosition(scene.scale.width-40,40);
  });
}

function titleOverlay(scene){
  ytFirstFrame(); ytReady();
  var cx=cam.width/2, cy=cam.height/2;
  var ov = scene.add.rectangle(cx,cy,cam.width,cam.height,0x1a1a2e,0.75).setScrollFactor(0).setDepth(70);
  var t = scene.add.text(cx,cy-90,"SUPER JUMP WORLD",{fontFamily:'Arial Black',fontSize:'44px',color:'#ffd23f',stroke:'#000',strokeThickness:6}).setOrigin(0.5).setScrollFactor(0).setDepth(71);
  var tw = scene.add.text(cx,cy-50,"MONDE "+(state.level+1)+" - "+state.levelName,{fontFamily:'Arial Black',fontSize:'22px',color:'#5cb3ff',stroke:'#000',strokeThickness:4}).setOrigin(0.5).setScrollFactor(0).setDepth(71);
  var t2 = scene.add.text(cx,cy-10,"Fleches / WASD : bouger\nEspace : sauter · Shift : courir\nMobile : ◀ ▶ A (saut) B (courir)",{fontFamily:'Arial',fontSize:'20px',color:'#fff',align:'center'}).setOrigin(0.5).setScrollFactor(0).setDepth(71);
  var t3 = scene.add.text(cx,cy+90,"TOUCHE POUR JOUER",{fontFamily:'Arial Black',fontSize:'26px',color:'#7dff7d'}).setOrigin(0.5).setScrollFactor(0).setDepth(71);
  scene.tweens.add({targets:t3, alpha:0.3, duration:600, yoyo:true, repeat:-1});
  var start = function(){
    if(state.started) return;
    state.started=true;
    [ov,t,tw,t2,t3].forEach(function(o){o.destroy();});
    safePlay(scene,'music',{loop:true,volume:0.35});
  };
  scene.input.once('pointerdown',start);
  scene.input.keyboard.once('keydown',start);
  if(location.search.indexOf('auto')>=0){ start(); window.__auto=true; }
  if(window.__auto) scene.time.delayedCall(2500,function(){ document.title='TEX '+['hero_idle','hero_runA','coin','ground','dirt','grumpo'].map(function(k){return k+'='+scene.textures.exists(k);}).join(','); });
}

// ---------------- boot ----------------
var config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960, height: 540,
  backgroundColor: '#5c94fc',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: GRAV }, debug: false } },
  scene: [GameScene]
};
function safePlay(sc,k,o){ try{ if(sc && sc.sound && sc.cache.audio.exists(k)) sc.sound.play(k,o); }catch(e){ console.warn('sfx fail',k,e&&e.message); } }
var game = new Phaser.Game(config); window.__game = game; window.__fns = {die:die, hurt:hurt, winLevel:winLevel, respawn:respawn};
})();
