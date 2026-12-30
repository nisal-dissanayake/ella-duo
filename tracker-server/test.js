const a=require('assert'),m=require('./mock.js'),now=Date.now();
a.equal(m.post({action:'read'}).reason,'not_set_up');m.ctx.setup();const pin=m.props.pin;a.match(pin,/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
a.equal(m.post({action:'read'}).reason,'wrong_pin');a.equal(m.post({action:'read',pin:'x'}).reason,'wrong_pin');a.ok(!JSON.stringify(m.ctx.doGet()).includes('lat'));
const P=o=>m.post({pin:pin.toLowerCase(),...o});a.deepEqual(P({action:'read'}).bags.map(b=>b.last),[null,null]);
a.ok(P({action:'send',bag:'peak',lat:6.87,lon:81.05,ts:now-5000,alt:1000,speed:1}).ok);P({action:'send',bag:'peak',lat:6.88,lon:81.05,ts:now-9000});a.equal(P({action:'read'}).bags[1].last.lat,6.87);
a.equal(P({action:'send',bag:'peak',lat:'<b>',lon:1,ts:now}).reason,'bad_point');a.equal(P({action:'send',bag:'x'}).reason,'bad_request');
// flespi
m.setUp(()=>({code:401,body:{}}));a.equal(P({action:'connect',bag:'arch',source:'flespi',device:'12',token:'S'}).reason,'token_refused');
const tl=(v,ts)=>({value:v,ts});m.setUp(()=>({code:200,body:{result:[{id:12,telemetry:{'position.latitude':tl(6.93,now/1000),'position.longitude':tl(79.85,now/1000),'position.speed':tl(36,now/1000),'battery.level':tl(80,1)}}]}}));
a.deepEqual({...P({action:'connect',bag:'arch',source:'flespi',device:'12',token:'S'})},{ok:true,position:true});let r=P({action:'read'});a.equal(r.bags[0].last.speed,10);a.equal(r.bags[0].source,'flespi');a.ok(!JSON.stringify(r).includes('"S"'));a.equal(m.calls.at(-1)[1].headers.Authorization,'FlespiToken S');
const n=m.calls.length;P({action:'read'});a.equal(m.calls.length,n,'pull is limited');a.equal(P({action:'send',bag:'arch',lat:1,lon:1,ts:now}).reason,'other_source');
// traccar: a saved token never goes to another server
a.equal(P({action:'connect',bag:'arch',source:'traccar',device:'3',server:'https://evil.example'}).reason,'no_token');a.equal(P({action:'connect',bag:'arch',source:'traccar',device:'3',server:'http://x.y',token:'t'}).reason,'bad_server');
m.setUp(()=>({code:200,body:[{latitude:6.9,longitude:79.8,altitude:5,speed:10,course:90,fixTime:new Date(now).toISOString(),attributes:{batteryLevel:55,sat:9}}]}));a.ok(P({action:'connect',bag:'arch',source:'traccar',device:'3',server:'https://demo.traccar.org/',token:'t'}).position);r=P({action:'read'}).bags[0];a.equal(Math.round(r.last.speed*100),514);a.equal(r.trail.length,1);
a.equal(P({action:'connect',bag:'arch',source:'flespi',device:'12'}).reason,'no_token');
m.setUp(()=>({code:500,body:{}}));delete m.cache['pulled-arch'];a.equal(P({action:'read'}).bags[0].problem,'service_500');
P({action:'erase',bag:'arch'});a.equal(P({action:'read'}).bags[0].last,null);console.log('server tests ok');
