const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:4190/falegnameria/';
(async()=>{const b=await chromium.launch(U[4]=='s'&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{});
const prova=async(n,W,H,rid)=>{const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,reducedMotion:rid?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message));p.on('response',r=>r.status()>=400&&console.log(n,r.status(),r.url()));
const cdp=await c.newCDPSession(p),T=(t,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t=='touchEnd'?[]:[{x:W*.3,y}]});
const dito=async(a,z)=>{await T('touchStart',H*a);for(let i=1;i<9;i++){await T('touchMove',H*(a+(z-a)*i/8));await p.waitForTimeout(16)}await T('touchEnd')};
const st=()=>p.evaluate(()=>[document.querySelector('#film').className,scrollY|0,document.querySelector('#pannello').inert,document.querySelector('#inizio').className].join('/'));const foto=k=>p.screenshot({path:`${__dirname}/w-${n}-${k}.png`});
const fine=()=>p.waitForSelector('.aperto',{timeout:15000}),ini=()=>p.waitForFunction(()=>document.querySelector('#film').className==='',null,{timeout:12000});
await p.goto(U);await p.waitForTimeout(2000);await dito(.8,.4);await fine();await p.waitForTimeout(2500);await foto(1);
await p.check('#legno-noce',{force:true});await dito(.55,.85);if(!rid){await p.waitForTimeout(1500);await foto(2);console.log(n,'a metà',await st())}await ini();
const q=await p.evaluate(()=>{const x=document.querySelector('#ritorno').getVideoPlaybackQuality();return x.droppedVideoFrames+'/'+x.totalVideoFrames});await p.waitForTimeout(900);await foto(3);console.log(n,'tornato',await st(),'persi',q);
await dito(.8,.4);await fine();console.log(n,'secondo giro',await st());await p.waitForTimeout(700);await p.tap('#rivedi');if(!rid)await p.waitForTimeout(1200);if(!rid)console.log(n,'rivedi',await st());await fine();await p.waitForTimeout(700);
await dito(.3,.05);await p.waitForTimeout(600);const y=await p.evaluate(()=>scrollY);await dito(.2,.35);await p.waitForTimeout(500);console.log(n,'giù',y,'scorrendo su resta',await st());await c.close()};
await Promise.all([prova('t',390,844),prova('r',390,844,1)]);await prova('i',1180,820);await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
