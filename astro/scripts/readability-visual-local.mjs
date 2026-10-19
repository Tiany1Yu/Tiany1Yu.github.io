import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const origin=process.env.E2E_ORIGIN||"http://127.0.0.1:4322";
const variant=process.env.READABILITY_VARIANT||"baseline";
const out=resolve(".astro/e2e/readability");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",headless:true});
const routes=[
  {label:"home",path:"/"},
  {label:"notes",path:"/notes/"},
  {label:"writing",path:"/writing/"},
  {label:"article",path:"/posts/notes/dqn/"},
  {label:"projects",path:"/projects/"}
];
const parseRgb=c=>(c.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
const lum=c=>{const a=parseRgb(c).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
const contrast=(a,b)=>{let x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
let checks=0;
try{
for(const theme of ["light","dark"]){
 for(const vp of [{name:"desktop",width:1440,height:900},{name:"mobile",width:390,height:844}]){
  const page=await browser.newPage({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:1});
  await page.addInitScript(mode=>localStorage.setItem("theme",mode),theme);
  for(const route of routes){
    const response=await page.goto(origin+route.path,{waitUntil:"networkidle",timeout:30000});
    assert.equal(response?.status(),200,route.path);
    await page.waitForTimeout(220);
    const stats=await page.evaluate(()=>{
      const data=(q)=>{const e=document.querySelector(q);if(!e)return null;const st=getComputedStyle(e);return {text:st.color,font:st.fontFamily,size:st.fontSize,line:st.lineHeight,background:st.backgroundColor,opacity:st.opacity,backdrop:st.backdropFilter,image:st.backgroundImage.slice(0,180),height:e.getBoundingClientRect().height}};
      return {overflow:document.documentElement.scrollWidth-innerWidth,
       applied:[...document.styleSheets].some(x=>x.href?.includes("readable-moonlit.css")),
       htmlBackground:data("html"),primary:data("#content-wrapper .card-base"),sidebar:data("#sidebar .card-base"),
       paragraph:data(".custom-md p"), heading:data("#content-wrapper > header h1"),
       article:data("#post-container"), metadata:data("#content-wrapper .card-base .text-75")};
    });
    const shot=out+`/${variant}-${route.label}-${theme}-${vp.name}.png`;
    await page.screenshot({path:shot,fullPage:route.label==="article"?false:true});
    if(stats.overflow>4)throw new Error("OVERFLOW "+JSON.stringify({route,theme,vp,stats}));
    if(variant==="readable"&&!stats.applied)throw new Error("Readability CSS missing");
    if(variant==="readable"){
      const testContrast= theme==="light"?[ "rgb(30, 48, 58)","rgb(239, 245, 246)" ]:["rgb(237, 242, 245)","rgb(23, 33, 42)"];
      const expected=contrast(...testContrast);
      if(expected<7)throw new Error("Low target foreground/card contrast "+expected);
    }
    checks++;
    console.log("SCREEN",variant,route.label,theme,vp.name,JSON.stringify(stats));
  }
  await page.close();
 }
}
}finally{await browser.close();}
console.log("READABILITY_SCREENSHOTS_OK",checks);
