import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
Deno.serve(async(req)=>{
 const id=new URL(req.url).pathname.split("/").filter(Boolean).pop();
 if(!id||!/^[0-9a-f-]{36}$/i.test(id))return new Response("Not found",{status:404});
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 const{data,error}=await db.from("photos").select("redirect_url").eq("id",id).maybeSingle();
 if(error||!data?.redirect_url)return new Response("Not found",{status:404});
 let dest:URL;try{dest=new URL(data.redirect_url);if(!["http:","https:"].includes(dest.protocol))throw Error()}catch{return new Response("Invalid destination",{status:400})}
 return new Response(null,{status:302,headers:{"Location":dest.toString(),"Cache-Control":"no-store"}});
});