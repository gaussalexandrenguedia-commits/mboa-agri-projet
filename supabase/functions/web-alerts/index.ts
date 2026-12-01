import {createClient} from 'npm:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const out = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});
Deno.serve(async req => {
  try {
    if (!['GET','POST'].includes(req.method)) return out({detail:'Méthode non autorisée.'},405);
    const authorization = req.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) return out({detail:'Connexion requise.'},401);
    const verify = await fetch('https://backend-fastapi-d97b775d.fastapicloud.dev/api/communes?page_size=1', {headers:{authorization},signal:AbortSignal.timeout(8000),redirect:'error'});
    if (!verify.ok) return out({detail:'Session non valide ou indisponible.'},[401,403].includes(verify.status)?401:503);
    if (req.method === 'GET') {
      const {data,error} = await db.from('web_alerts').select('id,crop,commune,message,created_at').order('id',{ascending:false}).limit(50);
      return error ? out({detail:'Alertes indisponibles.'},503) : out(data);
    }
    let body;
    try { body = await req.json(); } catch { return out({detail:'Signalement invalide.'},400); }
    const row: Record<string,string> = {};
    for (const [field,max] of [['crop',80],['commune',120],['message',400]] as const) {
      const value = typeof body?.[field] === 'string' ? body[field].trim() : '';
      if (!value || value.length > max) return out({detail:'Complétez les trois champs du signalement.'},400);
      row[field] = value;
    }
    const {error} = await db.from('web_alerts').insert(row);
    return error ? out({detail:'Publication indisponible.'},503) : out({published:true},201);
  } catch { return out({detail:'Service temporairement indisponible.'},503); }
});
