import {validateState} from '../dist/db.js';
import {emailAddress,failure,json,readJson,sameOrigin,sha256,uuid,utf8} from './http.mjs';

export const teamByteLimit=1500000;
const maximumTeams=5, maximumGuests=8, inviteLife=7*86400000;
const entryPrefix='/api/team/';

async function member(db,id,user){
  return db.prepare(`SELECT t.id,t.name,t.revision,t.updated,
    CASE WHEN t.owner=? THEN 'owner' ELSE m.role END AS role
    FROM ced_team t LEFT JOIN ced_member m ON m.team=t.id AND m.user=?
    WHERE t.id=? AND (t.owner=? OR m.user IS NOT NULL)`).bind(user,user,id,user).first();
}
const canEdit=role=>role==='owner'||role==='editor';

function snapshot(value){
  if(!validateState(value)||!value.settings.name.trim()||!Number.isSafeInteger(value.revision))return null;
  const data=JSON.stringify(value);
  return utf8.encode(data).length<=teamByteLimit?data:null;
}

async function create(db,user,body,now){
  const data=snapshot(body?.state);
  if(!data||!uuid(body?.id))return failure('Confira os dados ou reduza o tamanho da cópia enviada.',400);
  const name=body.state.settings.name;
  const result=await db.prepare(`INSERT OR IGNORE INTO ced_team(id,owner,name,snapshot,updated)
    SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM ced_team WHERE owner=?)<?`).bind(body.id,user.id,name,data,now,user.id,maximumTeams).run();
  if(result.meta.changes)return json({id:body.id,name,role:'owner',revision:0,updated:now});
  const existing=await member(db,body.id,user.id);
  return existing?.role==='owner'?json(existing):failure('Você já atingiu o limite de equipes.',409);
}

async function update(db,user,team,body,now){
  if(!canEdit(team.role))return failure('Sua permissão permite apenas visualizar.',403);
  const data=snapshot(body?.state);
  if(!data||!Number.isSafeInteger(body?.base)||body.base<0||!uuid(body?.mutation))return failure('Confira os dados ou reduza o tamanho da cópia enviada.',400);
  const result=await db.prepare(`UPDATE ced_team SET snapshot=?,name=?,revision=revision+1,updated=?,last_mutation=?
    WHERE id=? AND revision=? AND (owner=? OR EXISTS(SELECT 1 FROM ced_member WHERE team=? AND user=? AND role='editor'))`)
    .bind(data,body.state.settings.name,now,body.mutation,team.id,body.base,user.id,team.id,user.id).run();
  if(result.meta.changes)return json({revision:body.base+1,updated:now});
  const repeated=await db.prepare(`SELECT revision,updated FROM ced_team WHERE id=? AND revision=? AND last_mutation=? AND snapshot=?
    AND (owner=? OR EXISTS(SELECT 1 FROM ced_member WHERE team=? AND user=? AND role='editor'))`)
    .bind(team.id,body.base+1,body.mutation,data,user.id,team.id,user.id).first();
  return repeated?json(repeated):failure('A cópia online mudou. Sua versão está salva neste aparelho.',409);
}

async function invite(db,user,team,body,now){
  if(team.role!=='owner')return failure('Somente o proprietário cria convites.',403);
  const email=typeof body?.email==='string'?body.email.trim().toLowerCase():null;
  if(!emailAddress(email)||email===user.email||!['viewer','editor'].includes(body?.role))return failure('Confira o e-mail e a permissão do sócio.',400);
  const code='ced-'+crypto.randomUUID()+'-'+crypto.randomUUID();
  const digest=await sha256(code);
  const result=await db.prepare(`INSERT INTO ced_invite(digest,team,email,role,until_ms)
    SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM ced_invite WHERE team=? AND accepted_user IS NULL AND until_ms>?) < ?`)
    .bind(digest,team.id,email,body.role,now+inviteLife,team.id,now,maximumGuests).run();
  return result.meta.changes?json({code,until:now+inviteLife}):failure('Há convites demais pendentes nesta equipe.',409);
}

async function accept(db,user,body,now){
  if(typeof body?.code!=='string'||!/^ced-[0-9a-f-]{73}$/.test(body.code))return failure('Confira o código de convite.',400);
  const digest=await sha256(body.code);
  const invitation=await db.prepare(`SELECT i.team,t.owner,i.accepted_user FROM ced_invite i
    JOIN ced_team t ON t.id=i.team WHERE i.digest=? AND i.email=? AND i.until_ms>?`).bind(digest,user.email,now).first();
  if(!invitation || invitation.owner===user.id)return failure('Convite vencido ou destinado a outra conta.',404);
  if(!invitation.accepted_user){
    // D1 executes both statements atomically. The existing member's role is never overwritten by an invitation.
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO ced_member(team,user,email,role)
        SELECT team,?,email,role FROM ced_invite WHERE digest=? AND email=? AND until_ms>? AND accepted_user IS NULL
        AND (SELECT COUNT(*) FROM ced_member WHERE team=?)<?
        AND (SELECT COUNT(*) FROM ced_member WHERE user=?)<?`)
        .bind(user.id,digest,user.email,now,invitation.team,maximumGuests,user.id,maximumTeams),
      db.prepare(`UPDATE ced_invite SET accepted_user=? WHERE digest=? AND accepted_user IS NULL
        AND EXISTS(SELECT 1 FROM ced_member WHERE team=? AND user=?)`).bind(user.id,digest,invitation.team,user.id)
    ]);
  }
  const membership=await member(db,invitation.team,user.id);
  return membership?json(membership):failure('Convite já utilizado ou limite de equipes atingido.',409);
}

export async function teamApi(request,db,user,now=Date.now()){
  if(!db)return failure('O espaço de equipe está em preparação.',503);
  if(!user)return failure('Entre com a sua conta para acessar a equipe.',401);
  const tail=new URL(request.url).pathname.slice(entryPrefix.length);
  let body;
  if(request.method!=='GET'){
    if(request.method!=='POST'||!sameOrigin(request))return failure('Ação indisponível neste endereço.',403);
    try{body=await readJson(request,teamByteLimit+3000);}
    catch(err){return failure('Não foi possível receber essa cópia.',err instanceof RangeError?413:400);}
  }
  if(tail==='list'&&request.method==='GET'){
    const {results}=await db.prepare(`SELECT t.id,t.name,t.revision,t.updated,
      CASE WHEN t.owner=? THEN 'owner' ELSE m.role END AS role
      FROM ced_team t LEFT JOIN ced_member m ON m.team=t.id AND m.user=?
      WHERE t.owner=? OR m.user IS NOT NULL ORDER BY t.updated DESC LIMIT 10`)
      .bind(user.id,user.id,user.id).all();
    return json({teams:results});
  }
  if(tail==='create'&&request.method==='POST')return await create(db,user,body,now);
  if(tail==='accept'&&request.method==='POST')return await accept(db,user,body,now);
  const [id,action,extra]=tail.split('/');
  if(!uuid(id)||extra!==undefined)return failure('Equipe não encontrada.',404);
  const team=await member(db,id,user.id);
  if(!team)return failure('Equipe não encontrada ou acesso revogado.',404);
  if(action==='snapshot'&&request.method==='GET'){
    // Recheck membership in the same query that returns the private snapshot.
    const row=await db.prepare(`SELECT revision,snapshot,updated FROM ced_team WHERE id=?
      AND (owner=? OR EXISTS(SELECT 1 FROM ced_member WHERE team=? AND user=?))`).bind(id,user.id,id,user.id).first();
    return row?json({...team,revision:row.revision,updated:row.updated,state:JSON.parse(row.snapshot)}):failure('Acesso revogado.',404);
  }
  if(action==='snapshot'&&request.method==='POST')return await update(db,user,team,body,now);
  if(action==='invite'&&request.method==='POST')return await invite(db,user,team,body,now);
  if(action==='members'&&request.method==='GET'&&team.role==='owner'){
    const {results}=await db.prepare('SELECT user,email,role FROM ced_member WHERE team=? ORDER BY email').bind(id).all();
    const pending=await db.prepare('SELECT digest,email,role,until_ms FROM ced_invite WHERE team=? AND accepted_user IS NULL AND until_ms>? ORDER BY until_ms DESC').bind(id,now).all();
    return json({members:results,invites:pending.results});
  }
  if(action==='role'&&request.method==='POST'&&team.role==='owner'&&typeof body?.user==='string'&&['viewer','editor'].includes(body.role)){
    const result=await db.prepare('UPDATE ced_member SET role=? WHERE team=? AND user=?')
      .bind(body.role,id,body.user).run();
    return result.meta.changes?json({ok:true}):failure('Sócio não encontrado nesta equipe.',404);
  }
  if(action==='cancel-invite'&&request.method==='POST'&&team.role==='owner'&&/^[0-9a-f]{64}$/.test(body?.digest??'')){
    const result=await db.prepare('DELETE FROM ced_invite WHERE team=? AND digest=? AND accepted_user IS NULL').bind(id,body.digest).run();
    return result.meta.changes?json({ok:true}):failure('Convite indisponível.',404);
  }
  if(action==='revoke'&&request.method==='POST'&&team.role==='owner'&&typeof body?.user==='string'&&body.user.length<=256){
    await db.batch([
      db.prepare(`UPDATE ced_invite SET accepted_user=? WHERE team=? AND email=(SELECT email FROM ced_member WHERE team=? AND user=?)`)
        .bind(body.user,id,id,body.user),
      db.prepare('DELETE FROM ced_member WHERE team=? AND user=?').bind(id,body.user)
    ]);
    return json({ok:true});
  }
  return failure('Ação indisponível para esta permissão.',403);
}
