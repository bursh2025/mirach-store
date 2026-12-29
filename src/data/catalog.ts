import { existsSync,readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import cutList from '../../source-data/reels.json'
import fitting from "./fitting.json"
import base from "./products.json";
import galileo from "../../source-data/galileo.json";
import instagram from "../../instagram.json";

export const {sizes, provisional, currency} = base;
export const sizeGuide = fitting.sizes
type FitDetails={composition?:string,modelHeight?:number,modelSize?:number,measurements?:Record<string,string>,includes?:string}
const fitById:Record<string,FitDetails>=fitting.items
export const brand={
  name:"MI.RA.CH. Couture", profile:"https://www.instagram.com/mi.ra.ch.couture/",
  address:"Минск, ул. Бобруйская, 6", mall:"ТРЦ Galileo", floor:galileo.shop.floor, hours:galileo.shop.workingHours,
  cityMap:"https://yandex.by/maps/org/galileo/1230897779/?ll=27.553685%2C53.890524&z=15",
  shop:galileo.url, map:"https://galileomall.by/map/?floor=3&shop=mi-ra-ch#interactive-map"
};
type Cut={post:string,credit?:string,align:number,extra?:{start:number,end:number,post?:string,credit?:string}[]}
const cuts:Record<string,Cut>=cutList
function reel(id:string,account='mi.ra.ch.couture'){
  const post=instagram.find(post=>post.id===id)
  if(!post || !/^[a-z0-9._]+$/i.test(account) || post.url!=='https://www.instagram.com/'+account+'/reel/'+id+'/')throw new Error("Missing post "+id)
  return post.url
}
const key=(path:string)=>path.split("/").pop()!.replace(/\.webp$/,"");
export const products=base.items.map(item=>{
 const look=galileo.data.looks.find(l=>l.id===item.id);
 const campaign=galileo.data.campaign.find(p=>key(p.image)===item.photo);
 const tips=galileo.data.styling.find(s=>s.id===look?.stylingGuideId)?.outfits||[];
 const edited=Boolean(item.reelFrames||item.galileoOriginal);
 const primary=campaign||{image:item.photo+'.webp',alt:item.name+' — MI.RA.CH. Couture на городской прогулке'};
 const frames=[primary,...(look?.frames||[]),...tips];
 const photos=Array.from(new Map(frames.map(f=>[key(f.image),{key:key(f.image),alt:f.alt}])).values());
 if(!photos.length || !photos.some(p=>p.key===item.photo))throw new Error('Нет фото '+item.name);
 const motion='videos/'+item.id+'.mp4'
 const clip=existsSync('public/'+motion)?motion:null
 const clipHash=clip?createHash('sha256').update(readFileSync('public/'+clip)).digest('hex'):null
 const cut=cuts[item.id]
 if(cut && (!clip||cut.post!==item.post))throw Error('Проверьте видео '+item.id)
 const alignment=cut?.align??50
 const additional=(cut?.extra||[]).filter((part,index,parts)=>parts.findIndex(p=>p.post===part.post)===index).flatMap(part=>part.post?[{url:reel(part.post,part.credit),author:part.credit||'mi.ra.ch.couture'}]:[])
 return {...item,fit:fitById[item.id]||{},clip,clipHash,alignment,edited,photos,tips:tips.map(t=>({name:t.name,image:key(t.image),alt:t.alt})),url:'catalog/'+item.id+'/',additional,instagram:item.post?reel(item.post,cut?.credit):null}
});
export type Product=typeof products[number];
export const palettes=[
 {name:'Спелая вишня',id:'wine',alt:'Винный костюм на фоне крупной вишни',ink:'#590e24',bg:'#ffc8c9',dot:'#81102a',items:['claret-vest','plum-fringe','bordeaux-gold','coral-vest']},
 {name:'Жемчужный свет',id:'cream',alt:'Молочный комплект и жемчужина в раковине',ink:'#573420',bg:'#fae1c8',dot:'#fff0cd',items:['ivory-set','ivory-shirt','white-dress','mint-dress']},
 {name:'Глубокий петроль',id:'petrol',alt:'Платье с шарфом и шар из морского стекла',ink:'#0a3f45',bg:'#b6dbdb',dot:'#15545b',items:['teal-scarf','navy-cape','emerald-fringe','graphite-suit']}
]
export const byId=(id:string)=>products.find(p=>p.id===id)!
export const misc=products.filter(p=>!palettes.some(t=>t.items.includes(p.id)));
export const frame=(base:string,key:string)=>base+"images/"+key+".webp";
export const fontCSS=(base:string)=>[['Manrope','manrope','normal'],['Cormorant','cormorant-garamond','normal'],['Cormorant','cormorant-garamond','italic']].map(([name,id,style])=>['latin','cyrillic'].map(lang=>"@font-face{font-family:"+name+";font-weight:100 900;font-style:"+style+";font-display:swap;src:url('"+base+"fonts/"+id+"-"+lang+"-wght-"+style+".woff2') format('woff2');unicode-range:"+(lang=='latin'?'U+0000-024F,U+2000-2BFF':'U+0400-052F,U+20BD')+'}').join('')).join('');
export const icons:Record<string,string>={
 stylist:'M12 3C11 9 10 10 4 11c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM19 2v5M16.5 4.5h5M5 16v5m-2.5-2.5h5',
 focus:'M9 4H5a1 1 0 0 0-1 1v4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4M14.4 12a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0Z',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 ruler:'M2 7h20v10H2zM6 7v5m4-5v3m4-3v5m4-5v3',
 share:'M12 15V3m-5 5 5-5 5 5M4 13v8h16v-8',
 menu:'M2 8h20M2 16h13',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5.5 5.5',
 fav:'M12 21S2 15 2 8.6C2 3 8.4 1 12 6c3.6-5 10-3 10 2.6C22 15 12 21 12 21Z',
 bag:'M4 7.6h16l1.2 13.6H2.8L4 7.6ZM8 9V6a4 4 0 0 1 8 0v3',
 next:'M4 12h16M13 5l7 7-7 7',up:'M12 21V3M5 10l7-7 7 7',ne:'M5 19 19 5M6 5h13v13',more:'M5 12h14M12 5v14',
 x:'M5 5l14 14M5 19 19 5',tick:'m4 12 5 5L20 6',prev:'M20 12H4M11 5l-7 7 7 7',
 down:'m6 9 6 6 6-6',minus:'M5 12h14',play:'M6 3.5v17L20 12Z',location:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
}
