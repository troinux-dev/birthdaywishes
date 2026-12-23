"""v0.17.0 tables: saved birthdays, notification prefs, page alert prefs, guest reminders, reminder log."""
import subprocess, json, sys
DB=sys.argv[1] if len(sys.argv)>1 else 't17'
U={'neo':'11111111-1111-1111-1111-111111111111','eve':'22222222-2222-2222-2222-222222222222'}
E={'neo':'neo@test.dev','eve':'eve@test.dev'}
def q(sql, who=None):
    pre="begin;"
    if who=='anon': pre+="set local role anon; set local request.jwt.claims = '{\"role\":\"anon\"}';"
    elif who: pre+=f"set local role authenticated; set local request.jwt.claims = '{json.dumps({'sub':U[who],'email':E[who],'role':'authenticated'})}';"
    r=subprocess.run(['psql','-h','/tmp','-p','5499','-U','postgres','-d',DB,'-qAt','-v','ON_ERROR_STOP=1','-c',pre+sql+";commit;"],capture_output=True,text=True)
    out=[l for l in r.stdout.strip().split('\n') if l]
    return (r.returncode==0, out[-1] if out else '', r.stderr.strip().split('\n')[0])
ok=bad=0
def check(name, cond, info=''):
    global ok,bad
    if cond: ok+=1; print('PASS',name)
    else: bad+=1; print('FAIL',name,info)
q("delete from public.birthdays; delete from auth.users")
for k in U: q(f"insert into auth.users(id,email,created_at) values ('{U[k]}','{E[k]}', now())")
# saved birthdays
r=q("insert into public.saved_birthdays(first_name,birth_month,birth_day,remind_days) values ('Mom',12,31,'{30,10,5,1}') returning owner_id",'neo')
check('saved: owner set from login', r[0] and r[1]==U['neo'], r)
check('saved: cannot save for someone else', not q(f"insert into public.saved_birthdays(owner_id,first_name,birth_month,birth_day) values ('{U['eve']}','X',1,1)",'neo')[0])
check('saved: same person + day only once', not q("insert into public.saved_birthdays(first_name,birth_month,birth_day) values ('mom',12,31)",'neo')[0])
check('saved: bad schedule rejected', not q("insert into public.saved_birthdays(first_name,birth_month,birth_day,remind_days) values ('A',1,1,'{7}')",'neo')[0])
check('saved: bad month rejected', not q("insert into public.saved_birthdays(first_name,birth_month,birth_day) values ('A',13,1)",'neo')[0])
check('saved: stranger cannot see', q("select count(*) from public.saved_birthdays",'eve')[1]=='0')
check('saved: stranger cannot update', q("update public.saved_birthdays set first_name='X' returning 1",'eve')[1]=='')
check('saved: stranger cannot delete', q("delete from public.saved_birthdays returning 1",'eve')[1]=='')
check('saved: anon has no access', not q("select count(*) from public.saved_birthdays",'anon')[0])
check('saved: owner reads own', q("select count(*) from public.saved_birthdays",'neo')[1]=='1')
# notification prefs
r=q("insert into public.notification_prefs(remind_days,wishes,channels) values ('{30,10}','off','{app}') returning user_id",'neo')
check('prefs: saved for me', r[0] and r[1]==U['neo'], r)
r=q("insert into public.notification_prefs(user_id,remind_days) values ('"+U['neo']+"','{5}') on conflict (user_id) do update set remind_days=excluded.remind_days returning remind_days::text",'neo')
check('prefs: upsert works', r[0] and r[1]=='{5}', r)
check('prefs: cannot write someone else’s', not q(f"insert into public.notification_prefs(user_id) values ('{U['eve']}')",'neo')[0])
check('prefs: bad channel rejected', not q("update public.notification_prefs set channels='{sms}'",'neo')[0])
check('prefs: stranger cannot read', q("select count(*) from public.notification_prefs",'eve')[1]=='0')
check('prefs: anon no access', not q("select count(*) from public.notification_prefs",'anon')[0])
# page alert prefs
bid=q("insert into public.birthdays(first_name,birth_date,celebrate_on) values ('Sipho','1990-06-01', (current_date + 20)) returning id",'neo')[1]
slug=q(f"select slug from public.birthdays where id='{bid}'")[1]
check('page prefs: owner sets schedule', q(f"insert into public.page_alert_prefs(birthday_id,remind_days,wishes) values ('{bid}','{{10}}','instant') returning wishes",'neo')[1]=='instant')
check('page prefs: stranger cannot set', not q(f"insert into public.page_alert_prefs(birthday_id) values ('{bid}') on conflict (birthday_id) do update set wishes='off'",'eve')[0])
check('page prefs: stranger cannot read', q("select count(*) from public.page_alert_prefs",'eve')[1]=='0')
# guest reminders
check('remind me: anon can sign up', q(f"select public.remind_me('{slug}','https://push.example/abc','k'||repeat('x',80),'auth123')",'anon')[1]=='ok')
check('remind me: same browser twice = one row', q(f"select public.remind_me('{slug}','https://push.example/abc','k2','a2')",'anon')[1]=='ok' and q("select count(*) from public.guest_reminders")[1]=='1')
check('remind me: http endpoint rejected', not q(f"select public.remind_me('{slug}','http://evil/x','k','a')",'anon')[0])
check('remind me: unknown page', q("select public.remind_me('nope','https://p/x','k','a')",'anon')[1]=='missing')
old=q("insert into public.birthdays(first_name,birth_date,celebrate_on) values ('Old','1980-01-01',current_date - 10) returning slug",'neo')[1]
check('remind me: closed after Memories begin', q(f"select public.remind_me('{old}','https://p/y','k','a')",'anon')[1]=='closed')
check('guest reminders: anon cannot read the list', not q("select count(*) from public.guest_reminders",'anon')[0])
check('guest reminders: owner cannot read the list', not q("select count(*) from public.guest_reminders",'neo')[0])
q(f"select public.forget_me('{slug}','https://push.example/abc')",'anon')
check('forget me removes it', q("select count(*) from public.guest_reminders")[1]=='0')
# reminder log
check('reminder log: no API access', not q("select count(*) from public.reminder_log",'neo')[0] and not q("select count(*) from public.reminder_log",'anon')[0])
# cascade
q(f"delete from public.birthdays where id='{bid}'",'neo')
check('deleting a page removes its schedule', q("select count(*) from public.page_alert_prefs")[1]=='0')
print(f"{ok}/{ok+bad}")
