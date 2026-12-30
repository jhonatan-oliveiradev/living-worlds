import test from 'node:test';
import assert from 'node:assert/strict';
import {CatCycle,createRoute,trainCars,advanceDistance,seededRandom} from '../apps/midnight/src/world.ts';

test('cat has long quiet sleep, ordered phases and natural variable durations',()=>{
 const cycle=new CatCycle(3003);const states:string[]=[];let first=cycle.current();
 assert.equal(first.state,'observe');assert.ok(first.secondsRemaining>=35&&first.secondsRemaining<=95);
 for(let i=0;i<10000;i++){const moment=cycle.advance(.1);if(moment.state!==first.state){states.push(moment.state);if(moment.state==='sleep')assert.ok(moment.secondsRemaining>=119.9&&moment.secondsRemaining<=300);first=moment;}if(states.length>=5)break;}
 assert.deepEqual(states,['settle','sleep','wake','stretch','observe']);
});
test('pause and resume do not skip cat poses',()=>{
 const cycle=new CatCycle(7);const before=cycle.current();
 assert.deepEqual(cycle.advance(900,true),before);
 assert.deepEqual(cycle.advance(NaN),before);
 assert.ok(Math.abs(cycle.advance(900).secondsRemaining-before.secondsRemaining+.1)<1e-9);
});
test('seeded behavior is reproducible and varied',()=>{
 const a=seededRandom(12),b=seededRandom(12);
 const first=a();assert.equal(first,b());const second=a();assert.equal(second,b());assert.notEqual(first,second);
});
test('route follows distance rather than control point index',()=>{
 const route=createRoute([{x:0,y:0},{x:10,y:0},{x:10,y:30}]);
 assert.equal(route.length,40);assert.deepEqual(route.at(25),{x:10,y:15,angle:Math.PI/2});
 assert.deepEqual(route.at(-1),{x:0,y:0,angle:0});
 assert.equal(route.at(100).y,30);
});
test('train cars follow curved route separately and disappear outside bounds',()=>{
 const route=createRoute([{x:0,y:0},{x:10,y:0},{x:10,y:30}]);
 assert.deepEqual(trainCars(route,15,3,10).map(c=>[c.index,c.x,c.y]),[[0,10,5],[1,5,0]]);
 assert.equal(trainCars(route,60,3,10).length,1);
 assert.deepEqual(trainCars(route,NaN,3,10),[]);
});
test('invalid routes are rejected and travel does not jump after suspension',()=>{
 assert.throws(()=>createRoute([{x:0,y:0},{x:0,y:0}]));
 assert.throws(()=>createRoute([{x:0,y:0},{x:NaN,y:1}]));
 assert.equal(advanceDistance(100,40,600),104);
 assert.equal(advanceDistance(100,40,600,true),100);
});
