import test from 'node:test';
import assert from 'node:assert/strict';
import {choiceWeaponDescription} from '../src/choice-presentation.ts';
import {WEAPONS,WEAPON_IDS} from '../src/weapons.ts';
test('selection cards use the current base weapon data, not stale marketing damage',()=>{
 for(const id of WEAPON_IDS){const spec=WEAPONS[id],text=choiceWeaponDescription(id)!;
 assert.ok(text.includes(`${spec.magazineSize}발`),id);
 assert.ok(text.includes(`피해 ${spec.damage}`),id);
 assert.ok(text.includes(`${spec.reloadSeconds}초`),id);
 assert.ok(text.startsWith('기본 수치'),id);}
});
test('choice text does not invent combat values for nonweapon settings',()=>{assert.equal(choiceWeaponDescription('harbor'),null);assert.equal(choiceWeaponDescription('robot'),null);});
