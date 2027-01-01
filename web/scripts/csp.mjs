// Writes index.html's Content-Security-Policy from scripts/csp.json and fragment-kit.config.json.
// A fork changes its hosts in the config, then runs this. --check only reports a policy that is out of date.
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {hostsFrom} from '../src/hosts.js';

const META=/(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)/;
const origins=list=>[...new Set(list.map(href=>new URL(href).origin))].join(' ');

/** The policy, with {content}, {service}, {apptron} and {ai} replaced by the config's origins. */
export function policy(directives,input){
  const hosts=hostsFrom(input),values={
    content:origins([hosts.content]),service:origins([hosts.service]),apptron:origins(hosts.apptron),
    ai:origins(Object.values(input.ai?.deployments??{}).flatMap(({host})=>host?[host]:[])),
  };
  return Object.entries(directives).map(([name,sources])=>`${name} ${sources.replace(/\{(\w+)\}/g,(_,key)=>{
    if(!Object.hasOwn(values,key))throw Error(`The policy has no value for {${key}}.`);
    return values[key];
  })}`.replace(/ +/g,' ').trimEnd()).join('; ');
}
export function withPolicy(html,text){
  if(!META.test(html))throw Error('The page has no Content-Security-Policy to replace.');
  return html.replace(META,(_,before,after)=>before+text+after);
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const root=new URL('../',import.meta.url),read=file=>fs.readFile(new URL(file,root),'utf8');
  const html=await read('index.html'),next=withPolicy(html,policy(JSON.parse(await read('scripts/csp.json')),JSON.parse(await read('fragment-kit.config.json'))));
  if(next!==html){
    if(process.argv.includes('--check'))throw Error("index.html's security policy is out of date. Run node scripts/csp.mjs.");
    await fs.writeFile(new URL('index.html',root),next);console.log('Updated index.html.');
  }
}
