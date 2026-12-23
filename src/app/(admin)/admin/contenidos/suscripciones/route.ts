import { requireStaff } from "@/lib/supabase";
export async function GET(){
  const db=await requireStaff();
  const rows=["Correo,Fecha de consentimiento,Ventana"];
  for(let offset=0;;offset+=500){
    const {data,error}=await db.from("popup_subscriptions").select("email,consent_at,popup_id").order("email").range(offset,offset+499);
    if(error) return new Response(null,{status:503});
    for(const row of data) rows.push([row.email,row.consent_at,row.popup_id].map(value=>'"'+String(value).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(","));
    if(data.length<500) break;
  }
  return new Response("\ufeff"+rows.join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="suscripciones.csv"'}});
}
