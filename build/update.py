p='view.html'
s=open(p).read()
s=s.replace('max="384"','max="768"').replace('value=".25" selected','value=".25"').replace('value=".5">½','value=".5" selected>½').replace('Contact shells','Contacts').replace('<small>Drag to orbit','<button class="button" id="closeup">Zoom</button><button class="button" id="wide">Expand</button><small>Drag to orbit').replace('Rise · Dega','Height · Dega')
s=s[:s.index('<div class="info"><h3>')]+'''<div class="info"><h3>Inside the exchange</h3><p>Drag to orbit. Scrub through the two steps, push-off, contact and recovery. Select Contacts to inspect the chest spheres and forward leg capsules. Height tracks each body centre above the ground.</p>
<p>Flight uses gravity, drag and a timed wing force. Contact transfers momentum, then a spring and damper absorb landing while friction limits skid. Planted feet stay in place between steps except during a skid. Masses (2.8 and 3 kg), launch speeds, lift and contact response are illustrative. Poses and stepping are procedural. This is an adjustable 3D replay with a panoramic crowd backdrop.</p></div></section>
'''+s[s.index('<section id="notes"'):]
s=s.replace('</style>','''.cinema{position:fixed;inset:0;background:#10110f;z-index:10;overflow:auto;padding:10px}.cinema .spread{display:block}.cinema .values,.cinema .info{display:none}.cinema canvas{width:100%;height:calc(100dvh - 142px)}.cinema .bar{max-width:1100px;margin:10px auto}.bar{flex-wrap:wrap}#motion .bar small{letter-spacing:.5px}#motion .bar .button{padding:8px 12px}canvas{aspect-ratio:1.85}
@media(max-width:680px){canvas{aspect-ratio:1.32}.cinema canvas{height:min(60dvh,84vw)}#motion .bar .button{padding:8px 9px}}
</style>''')
s=s.replace('</html>',"""<script>document.querySelectorAll('nav button')[1].click()</script></html>""")
open(p,'w').write(s)
