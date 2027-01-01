// WorldLogicScript: quantum, nuclear and radiation (MIT)
(S => {
const { fail, kit:{formula,def,whole,pos,out} } = S;
const H=6.62607015e-34,C=299792458,EV=1.602176634e-19;
formula('photon',{wavelength:'+'},a=>({energyEv:H*C/(a.wavelength*1e-9)/EV,terahertz:C/(a.wavelength*1e-9)/1e12}));
formula('debroglie',{mass:'+kg',speed:'+'},a=>({nanometers:H/(a.mass*a.speed)*1e9}));
formula('uncertainty',{position:'+m'},a=>({momentum:H/(4*Math.PI*a.position)}));
formula('halflife',{amount:'0',half:'+',time:'0'},a=>({left:a.amount*.5**(a.time/a.half),decayed:a.amount*(1-.5**(a.time/a.half))}));
// binding energy in MeV from the mass of the separate parts and of the whole nucleus (atomic mass units)
formula('binding',{protons:'0',neutrons:'0',mass:'+'},a=>{const mev=(a.protons*1.007825+a.neutrons*1.008665-a.mass)*931.494;return{mev,perNucleon:mev/(a.protons+a.neutrons)}});
formula('massenergy',{mass:'0kg'},a=>({joules:a.mass*C*C}));
formula('radiation',{dose:'0',from:'+m=1',to:'+m',shield:'0m=0',halving:'+m=0.012'},a=>({dose:a.dose*(a.from/a.to)**2*.5**(a.shield/a.halving)}));
def({
  quantumbox:(level,width)=>{const n=whole(level,'level',1,1000),w=pos(width,'width in nanometers')*1e-9;return out('quantumbox',{energyEv:n*n*H*H/(8*9.1093837e-31*w*w)/EV})},
  // two-state system: probabilities from two real amplitudes, then one measurement
  qubit:(a,b)=>{
    const x=+a,y=+b,n=x*x+y*y;
    if(typeof a!='number'||typeof b!='number'||!(n>0)||!Number.isFinite(n))fail('Logic Error','use qubit(a, b) with two plain numbers, not both zero');
    return out('qubit',{zero:x*x/n,one:y*y/n,measured:Math.random()<x*x/n?0:1});
  }
});
})(globalThis.SWL ||= {});
