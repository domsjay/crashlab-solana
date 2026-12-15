import {createApp} from '../server/index.mjs';
const {handler}=await createApp({hosted:true});
export default function crashlab(req,res){
 // Vercel preserves the original URL on most routes; also handle an internally rewritten URL.
 const url=new URL(req.url,'https://crashlab.invalid');
 if(url.pathname==='/api/index'&&url.searchParams.has('__route'))req.url='/api/'+url.searchParams.get('__route');
 return handler(req,res);
}
