import {byId, products} from './catalog'

// Five colour families for the showroom. Every piece appears in one family.
export const fabrics=[
 {name:'Винный', ink:'#68172c', bloom:'#ffdad5', look:'claret-vest', items:['claret-vest','bordeaux-gold','coral-vest']},
 {name:'Жемчужный', ink:'#634323', bloom:'#f8e5c9', look:'ivory-set', items:['ivory-shirt','ivory-set','ivory-mesh','white-dress','mint-dress']},
 {name:'Изумрудный', ink:'#0d4540', bloom:'#c1e4d7', look:'emerald-fringe', items:['emerald-fringe','teal-scarf','navy-cape','graphite-suit']},
 {name:'Сливовый', ink:'#522443', bloom:'#ebd2e7', look:'plum-fringe', items:['plum-fringe','noir-glow','noir-beret','lace-matinee','bronze-suit']},
 {name:'Шоколадный', ink:'#60321c', bloom:'#f6d5bd', look:'cappuccino-jumpsuit', items:['cocoa-courtyard','cappuccino-jumpsuit','cocoa-maxi']}
]
export const onRail=['bordeaux-gold','cocoa-courtyard','emerald-fringe','plum-fringe','coral-vest','ivory-shirt'].map(byId)
const assigned=fabrics.flatMap(group=>group.items)
if(assigned.some(id=>!byId(id)) || new Set(assigned).size!==assigned.length || products.some(p=>!assigned.includes(p.id)))throw Error('Проверьте палитру моделей')
