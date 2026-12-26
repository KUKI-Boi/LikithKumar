export const lookout={name:'Telescope',title:'Starlight Islet',x:-110,z:-107,r:12,index:11}

// The crossing runs southeast along x = z. Distances start at the islet.
export const outerBank=-107, innerBank=-79
export const span=(innerBank-outerBank)*Math.SQRT2
export const along=(x:number,z:number)=>(x+z-2*outerBank)*Math.SQRT1_2
export const across=(x:number,z:number)=>(x-z)*Math.SQRT1_2
export function spanHeight(distance:number){
 const t=Math.min(1,Math.max(0,distance/span))
 return 3.15+1.6*t*t*(3-2*t)+.55*Math.sin(2*Math.PI*t)**2-.86*Math.sin(Math.PI*t)**2
}
