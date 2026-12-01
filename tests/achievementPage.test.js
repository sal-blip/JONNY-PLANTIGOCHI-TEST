import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {achievementResponse} from '../server/achievementPage.js';
import {achievementCatalog,achievementImage,achievementPath,vineTargets} from '../src/achievementCatalog.js';

test('the public achievement pages expose one crawler-readable image and play link per achievement',async()=>{
  for(const {id,title} of Object.values(achievementCatalog)){
    const url=new URL(achievementPath(id),'https://garden.test');
    const response=achievementResponse(new Request(url),url);
    assert.equal(response.status,200);
    const html=await response.text();
    assert.ok(html.includes(title));
    assert.ok(html.includes('property="og:image" content="https://garden.test'+achievementImage(id)+'"'));
    assert.ok(html.includes('property="og:image:width" content="1080"'));
    assert.ok(html.includes('property="og:image:height" content="1920"'));
    assert.ok(html.includes('<a href="/">Play Plantigochi</a>'));
    const png=await readFile(new URL('../public'+achievementImage(id),import.meta.url));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1920]);
  }
  const unknown=new URL('https://garden.test/achievements/constructor');
  assert.equal(achievementResponse(new Request(unknown),unknown).status,404);
});

test('Vine Trail keeps the onboarding milestone and has a finite ten-sun progression',()=>{
  assert.equal(vineTargets.find(target=>target>2),5);
  assert.equal(vineTargets.find(target=>target>8),10);
  assert.deepEqual(vineTargets.filter(target=>target<=24),[5,10,20]);
  assert.equal(vineTargets.find(target=>target>24),30);
  assert.equal(vineTargets.find(target=>target>150),157);
  assert.equal(vineTargets.find(target=>target>157),undefined);
});
