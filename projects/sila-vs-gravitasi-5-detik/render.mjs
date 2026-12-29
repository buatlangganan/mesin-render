import puppeteer from "puppeteer";
import {execFileSync} from "child_process";
import {mkdirSync,writeFileSync} from "fs";
import {pathToFileURL} from "url";
mkdirSync("frames",{recursive:true});mkdirSync("../../out",{recursive:true});
const browser=await puppeteer.launch({headless:"new",args:["--no-sandbox","--disable-gpu"]});
const page=await browser.newPage();
await page.goto(pathToFileURL(process.cwd()+"/preview.html").href+"?qa&render=1",{waitUntil:"load",timeout:120000});
await page.waitForFunction(()=>typeof window.__draw==="function",{timeout:120000});
for(let i=0;i<150;i++){
  const u=await page.evaluate(t=>window.__draw(t),i/30);
  writeFileSync(`frames/f${String(i).padStart(4,"0")}.jpg`,Buffer.from(String(u).split(",")[1],"base64"));
  if(i%30===0)console.log("frame",i);
}
await browser.close();
execFileSync("ffmpeg",["-y","-framerate","30","-i","frames/f%04d.jpg",
 "-c:v","libx264","-pix_fmt","yuv420p","-crf","17","-r","30",
 "../../out/sila-vs-gravitasi-5-detik.mp4"],{stdio:"inherit"});
console.log("render selesai");
