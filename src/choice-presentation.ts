import {isWeaponId,WEAPONS} from './weapons.ts';
/** Base specifications only: range, armor and progression can change actual damage. */
export function choiceWeaponDescription(value:string):string|null{
 if(!isWeaponId(value))return null;
 const spec=WEAPONS[value];
 const damage=spec.pellets>1?`${spec.damage} × ${spec.pellets}개 산탄`:`${spec.damage}`;
 const firing=spec.burstCount?`${spec.burstCount}점사 · `:'';
 return `기본 수치 · ${spec.magazineSize}발 · ${firing}피해 ${damage} · 재장전 ${spec.reloadSeconds}초`;
}
