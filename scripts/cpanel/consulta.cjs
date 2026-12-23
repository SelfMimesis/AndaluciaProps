const fs=process.getBuiltinModule('node:fs');
const endpoint=process.env.AP_SUPABASE_URL+"/rest/v1/rpc/ap_revision_2212";
const apikey=process.env.AP_SUPABASE_PUBLISHABLE_KEY;
if (!process.env.AP_SUPABASE_URL || !apikey) throw Error("Faltan los ajustes de la vista previa");
async function request(key) {
 const response=await fetch(endpoint,{method:"POST",headers:{apikey,"Content-Type":"application/json","x-ap-revision":key},body:"{}",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!response.ok) throw Error("RPC "+response.status);
 const rows=await response.json();
 if(!Array.isArray(rows)||!rows.length) throw Error("Sin fichas");
 return rows;
}
const load=()=>request(fs.readFileSync(__dirname+'/.revision-key','utf8').trim());
module.exports=load;
if(require.main===module) (async()=>{
 await request('incorrecta').then(()=>{throw Error('Acceso abierto')},e=>{if(!/^RPC 40[13]$/.test(e.message))throw e;console.log('DENEGADO',e.message)});
 const rows=await load();
 console.log('FICHAS',rows.length,'FOTOS',rows.flatMap(p=>p.images).length);
 if(rows.length!==1808)process.exitCode=1;
})();
