import {animate,inView,stagger} from "https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm";
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
const mural=document.querySelector(".hero-layout");
if(mural){const grid=document.createElement("div");grid.className="ceramic-mural";grid.setAttribute("aria-hidden","true");for(let i=0;i<24;i++){const tile=document.createElement("i");grid.append(tile)}mural.append(grid);animate(grid.children,{opacity:[0,1],scale:[.65,1],rotate:[-8,0]},{duration:.65,delay:stagger(.045),ease:"easeOut"});}
inView(".section-top",el=>{animate(el,{opacity:[.35,1],y:[22,0]},{duration:.65,ease:"easeOut"})});
}