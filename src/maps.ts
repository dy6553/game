export const MAPS={
 harbor:{name:'항구 지구',description:'큰길과 골목을 연결하는 항구 · 건물 표지로 입구·옥상 찾기',level:1},
 factory:{name:'폐공장',description:'색·번호로 구분한 생산동 · 중앙 통로와 양옆 우회로',level:3},
 snow:{name:'설원 연구소',description:'중앙 이글루와 아치 연구동 · 폭설 전에 입구 표지 확인',level:3},
 moon:{name:'달 기지',description:'거주동과 연결 통로 · 산소가 부족하면 쉼터 입구로',level:3},
} as const;
export type MapId=keyof typeof MAPS;
export type ExpansionMapId='snow'|'moon';
export function normalizeMap(value:unknown):MapId{return typeof value==='string'&&Object.hasOwn(MAPS,value)?value as MapId:'harbor';}
export function isExpansionMap(value:unknown):value is ExpansionMapId{return value==='snow'||value==='moon';}
export function canAccessMap(_value:unknown,_loggedIn:boolean,_level:number){return true;}
