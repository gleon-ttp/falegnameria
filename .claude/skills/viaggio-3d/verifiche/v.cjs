const {chromium,devices}=require('playwright');const U=process.argv[2]||'http://localhost:4190/falegnameria/';
(async()=>{const b=await chromium.launch(U[4]=='s'&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{});
const prova=async(n,o,modo)=>{const c=await b.newContext({...o,deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message));p.on('response',r=>r.status()>=400&&console.log(n,r.status(),r.url()));let kb=0;p.on('response',async r=>{kb+=+(r.headers()['content-length']||0)/1024});
 await p.goto(U);await p.waitForTimeout(2500);await p.screenshot({path:`${__dirname}/v-${n}-0.png`});const W=o.viewport.width,H=o.viewport.height;
 await p.evaluate(()=>{const v=document.querySelector('video');window.q=[];const f=(t,m)=>{q.push([t,m.presentedFrames]);v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)});
 const cdp=await c.newCDPSession(p);
 if(modo=='tap')await p.tap('#inizio .btn');else{const T=(t,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t=='touchEnd'?[]:[{x:W/2,y}]});await T('touchStart',H*.8);for(let i=1;i<9;i++){await T('touchMove',H*(.8-.06*i));await p.waitForTimeout(16)}await T('touchEnd')}
 if(modo=='shot'){for(const [i,t] of [[1,2100],[2,1500]]){await p.waitForTimeout(t);await p.screenshot({path:`${__dirname}/v-${n}-${i}.png`})}}
 await p.waitForSelector('.aperto',{timeout:15000});await p.waitForTimeout(1200);await p.screenshot({path:`${__dirname}/v-${n}-3.png`});
 console.log(n,JSON.stringify(await p.evaluate(()=>{const v=document.querySelector('video'),x=v.getVideoPlaybackQuality(),d=q.slice(1).map((a,i)=>a[0]-q[i][0]).sort((a,b)=>a-b);return{scrollY,tot:x.totalVideoFrames,persi:x.droppedVideoFrames,med:d[d.length>>1]|0,p95:d[d.length*.95|0]|0,max:d.at(-1)|0,largo:document.documentElement.scrollWidth-innerWidth}})),'KB',kb|0);
 const T=(t,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t=='touchEnd'?[]:[{x:W/2,y}]});await T('touchStart',H*.25);for(let i=1;i<9;i++){await T('touchMove',H*(.25-.025*i));await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(700);console.log(n,'poi scorre',await p.evaluate(()=>scrollY));
 await c.close()};
const m=(w,h)=>({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
await prova('tel',m(390,844),'swipe');await prova('ftel',m(390,844),'shot');await prova('ipad',m(1180,820),'tap');await prova('ipadv',m(820,1180),'swipe');await prova('rid',{...m(390,844),reducedMotion:'reduce'},'tap').catch(e=>console.log('rid',e.message.split('\n')[0]));await b.close()})()
