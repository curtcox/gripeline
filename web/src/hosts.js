// The addresses this editor contacts, from fragment-kit.config.json. A fork changes them there.
import {createConfig} from '../vendor/fragment-kit-v0.12.1/src/core/config.js';
import settings from '../fragment-kit.config.json' with {type:'json'};
/** Where 256t content is read, and the Apptron sites a pipeline may be handed to. */
export function hostsFrom(input){
  const {hashbin}=createConfig(input,{document:null});
  const apptron=(input.apptronOrigins??[]).map(value=>{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.pathname.endsWith('/'))throw Error('Invalid apptronOrigins address: '+value);
    return url.href;
  });
  return Object.freeze({content:hashbin.contentBase,service:hashbin.serviceBase,apptron:Object.freeze(apptron)});
}
export const hosts=hostsFrom(settings);
