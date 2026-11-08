export const BACKGROUNDS={
 hill:new URL('../../assets/got-book-one/wolves-of-winterfell/art/environments/execution-hill.png',import.meta.url).href,
 road:new URL('../../assets/got-book-one/wolves-of-winterfell/art/environments/wolfswood-road.png',import.meta.url).href,
 home:new URL('../../assets/got-book-one/wolves-of-winterfell/art/environments/winterfell-courtyard.png',import.meta.url).href,
};
const chapterFiles=import.meta.glob(['../../assets/got-book-one/wolves-of-winterfell/art/{cast,props,pups}/*.png','!**/*atlas*.png','!**/*preview*.png','!**/*checker*.png'],{eager:true,query:'?url',import:'default'});
const chapter=Object.fromEntries(Object.entries(chapterFiles).filter(([p])=>!/(atlas|preview|checker)/.test(p)).map(([p,url])=>[p.split('/').pop()!.replace('.png',''),url as string]));
const garedWalk=import.meta.glob('../../assets/got-book-one/prologue/art/animation/walk_gared_[0-3].png',{eager:true,query:'?url',import:'default'});
export const ART:Record<string,string>={...chapter,...Object.fromEntries(Object.entries(garedWalk).map(([p,url])=>[p.split('/').pop()!.replace('.png',''),url as string])),
 guard:new URL('../../assets/got-book-one/pixel-sprites/simplified-v02/native/north_soldier_household_spear_retainer.png',import.meta.url).href,
 sansa:new URL('../../assets/got-book-one/pixel-sprites/simplified-v02/native/sansa_stark.png',import.meta.url).href,
 rickon:new URL('../../assets/got-book-one/pixel-sprites/simplified-v02/native/rickon_stark.png',import.meta.url).href,
 catelyn:new URL('../../assets/got-book-one/pixel-sprites/simplified-v02/native/catelyn_stark.png',import.meta.url).href,
 horse:new URL('../../assets/got-book-one/prologue/art/horse_brown.png',import.meta.url).href,
};
export const REQUIRED=['walk_ned_0','walk_robb_0','walk_jon_0','walk_bran_0','action_ned_0','action_ned_1','action_ned_2','gared_bound','gared_covered','mother_wolf','theon','arya_home','jon_ghost','bran_pup','execution_stump',...['grey_wind','lady','nymeria','summer','shaggydog','ghost'].map(p=>'pup_'+p)];
