// Generative river ambience and a sparse pentatonic score. No network audio.
let context,master,filter,bed
const motif=[0,2,4,3,2,1,0,2,3,5,4,2,1,0,1,2,4,5,7,6,5,3,4,2]
export function environment(scene,on){
 if(!on&&!context)return
 if(!context){
   context=new AudioContext()
   master=context.createGain()
   master.gain.value=0
   master.connect(context.destination)
   const buffer=context.createBuffer(2,context.sampleRate*8,context.sampleRate)
   for(let ch=0;ch<2;ch++){
     const data=buffer.getChannelData(ch)
     let brown=0
     for(let i=0;i<data.length;i++){
       brown=(brown+.035*(Math.random()*2-1))*.989
       data[i]=brown*.8+(Math.random()-.5)*.078
     }
   }
   const river=context.createBufferSource()
   river.buffer=buffer
   river.loop=true
   filter=context.createBiquadFilter()
   filter.type='lowpass'
   bed=context.createGain()
   river.connect(filter).connect(bed).connect(master)
   river.start()
   let cursor=0
   function pluck(){
     if(master.gain.value>.01&&context.state==='running'){
       const t=context.currentTime
       const pitch=[146.83,164.81,220,246.94,293.66,329.63,440,493.88][motif[cursor%motif.length]]
       for(const [k,level,tail] of [[1,.109,5],[2.004,.037,2.5],[3.01,.013,1.8],[4.03,.007,.68],[.5,.032,6]]){
         const tone=context.createOscillator()
         const gain=context.createGain()
         tone.frequency.setValueAtTime(pitch*k*1.006,t)
         tone.frequency.exponentialRampToValueAtTime(pitch*k,t+.28)
         gain.gain.setValueAtTime(0,t)
         gain.gain.linearRampToValueAtTime(level,t+.012)
         gain.gain.exponentialRampToValueAtTime(.0001,t+tail)
         tone.connect(gain).connect(master)
         tone.start(t)
         tone.stop(t+tail+.1)
       }
       cursor++
     }
     setTimeout(pluck,[1700,2400,1150,900,2500,1350,3800,1200][cursor%8])
   }
   setTimeout(pluck,240)
 }
 if(on)context.resume()
 const now=context.currentTime
 master.gain.setTargetAtTime(on?.74:0,now,.25)
 filter.frequency.setTargetAtTime([1100,1800,7200,840,600][scene],now,.85)
 bed.gain.setTargetAtTime(scene===2?.43:.29,now,.6)
}
