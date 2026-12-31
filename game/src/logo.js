// The BARI letters, drawn once for the page and once as solid shapes standing in the ring. Unit height is 1.
// Each letter: width, outline, holes.
export const LETTERS=[
 [.62,[[0,0],[.48,0],[.62,.13],[.62,.42],[.54,.505],[.62,.59],[.62,.87],[.48,1],[0,1]],[[[.24,.19],[.37,.19],[.40,.22],[.40,.39],[.37,.42],[.24,.42]],[[.24,.60],[.37,.60],[.40,.63],[.40,.78],[.37,.81],[.24,.81]]]],
 [.70,[[0,0],[.235,0],[.268,.19],[.432,.19],[.465,0],[.70,0],[.50,1],[.20,1]],[[[.300,.38],[.400,.38],[.350,.70]]]],
 [.64,[[0,0],[.24,0],[.24,.37],[.30,.37],[.40,0],[.64,0],[.52,.42],[.62,.53],[.62,.87],[.48,1],[0,1]],[[[.24,.56],[.37,.56],[.40,.59],[.40,.78],[.37,.81],[.24,.81]]]],
 [.24,[[0,0],[.24,0],[.24,1],[0,1]],[]],
]
export const GAP=.075,WIDTH=LETTERS.reduce((a,l)=>a+l[0]+GAP,-GAP)
export const svg=(()=>{let x=0,d='';for(const[w,p,h]of LETTERS){for(const r of[p,...h])d+='M'+r.map(([a,b])=>`${((a+x)*100).toFixed(1)} ${(100-b*100).toFixed(1)}`).join('L')+'Z';x+=w+GAP}return`<svg viewBox="0 0 ${(WIDTH*100).toFixed(1)} 100" role="img" aria-label="BARI"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`})()
